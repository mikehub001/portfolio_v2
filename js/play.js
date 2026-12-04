/* Playful layer. Three effects, one set of rules.

   1. Name burst (home page): my name breaks into glitchy pixel bits in
      the full site palette, the bits pull back together into a small
      pixel character of me, and it walks for a few seconds. ~0.85s.
   2. Room pixel-fall: project cards and room buttons drop small pixels
      in that room's palette and shape, then the next page clears the
      last few. Lower intensity than the name burst. ~0.5s.
   3. Art sign: the hanging "Art & experiments" letters fall off, the page
      turns into little worms that slither into holes, then the Art page
      opens. ~0.65s including the short fade-in.

   Rules it never breaks:
   - Links stay ordinary links. Without this script, or if it fails,
     everything works normally.
   - Keyboard activation (Enter on a link) navigates instantly, exactly as
     without the effects. Ctrl/Cmd/Shift and middle clicks, new-tab and
     external links are left alone.
   - prefers-reduced-motion: no burst, no pixels, no worms. Navigation is
     instant, and the name shows the character standing still.
   - Canvas overlays are aria-hidden and never catch clicks. The cursor is
     the system cursor. No libraries. */

(function () {
    "use strict";

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var FLAG = "px-arrive";

    // The site's main palette at full intensity (for the name burst)
    var MAIN = ["#163853", "#1b5e8c", "#4f6f68", "#9cada7", "#b5523b",
        "#875d0f", "#2f7480", "#c2410c", "#5f6400", "#7a3b6e"];

    // Each room's shape, so rooms are told apart without colour.
    // Matches the shape markers in the stylesheet.
    var SHAPES = {
        hotel: "square", podcast: "circle", video: "triangle", aran: "diamond",
        maze: "cross", gone: "star", yikes: "hexagon", pubs: "pentagon"
    };

    // ---------- Small helpers ----------

    function store(value) {
        try {
            if (value === undefined) {
                var v = sessionStorage.getItem(FLAG);
                sessionStorage.removeItem(FLAG);
                return v ? JSON.parse(v) : null;
            }
            sessionStorage.setItem(FLAG, JSON.stringify(value));
        } catch (err) {
            // Storage blocked: the arrival effect just doesn't play
        }
        return null;
    }

    function layer() {
        var canvas = document.createElement("canvas");
        var ratio = window.devicePixelRatio || 1;
        canvas.className = "px-layer";
        canvas.setAttribute("aria-hidden", "true");
        canvas.width = Math.round(window.innerWidth * ratio);
        canvas.height = Math.round(window.innerHeight * ratio);
        document.body.appendChild(canvas);
        var ctx = canvas.getContext("2d");
        ctx.scale(ratio, ratio);
        return { canvas: canvas, ctx: ctx, w: window.innerWidth, h: window.innerHeight };
    }

    // Calls step(progress 0..1, elapsed ms) each frame for `ms`, then done()
    function animate(ms, step, done) {
        var start = null;
        function frame(now) {
            if (start === null) {
                start = now;
            }
            var t = Math.min(1, (now - start) / ms);
            step(t, now - start);
            if (t < 1) {
                window.requestAnimationFrame(frame);
            } else if (done) {
                done();
            }
        }
        window.requestAnimationFrame(frame);
    }

    function ease(t) {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function hexToRgb(hex) {
        var n = parseInt(hex.replace("#", ""), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function mix(hex, withHex, amount) {
        var a = hexToRgb(hex);
        var b = hexToRgb(withHex);
        return "rgb(" + a.map(function (c, i) {
            return Math.round(c + (b[i] - c) * amount);
        }).join(",") + ")";
    }

    // Draws one particle in a room's shape
    function drawShape(ctx, shape, x, y, size) {
        var r = size / 2;
        var cx = x + r;
        var cy = y + r;
        var i;
        ctx.beginPath();
        if (shape === "circle") {
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
        } else if (shape === "triangle") {
            ctx.moveTo(x, y);
            ctx.lineTo(x + size, cy);
            ctx.lineTo(x, y + size);
        } else if (shape === "diamond") {
            ctx.moveTo(cx, y);
            ctx.lineTo(x + size, cy);
            ctx.lineTo(cx, y + size);
            ctx.lineTo(x, cy);
        } else if (shape === "cross") {
            var t = size / 3;
            ctx.rect(x + t, y, t, size);
            ctx.rect(x, y + t, size, t);
        } else if (shape === "hexagon" || shape === "pentagon" || shape === "star") {
            var sides = shape === "hexagon" ? 6 : 5;
            var points = shape === "star" ? 10 : sides;
            for (i = 0; i < points; i += 1) {
                var angle = -Math.PI / 2 + i * 2 * Math.PI / points;
                var radius = shape === "star" && i % 2 ? r * 0.45 : r;
                ctx[i ? "lineTo" : "moveTo"](cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
            }
        } else {
            ctx.rect(x, y, size, size);
        }
        ctx.closePath();
        ctx.fill();
    }

    function navigate(href, arrival) {
        if (arrival) {
            store(arrival);
        }
        window.location.href = href;
    }

    // Which clicks get an effect: mouse and touch only, same-site, same tab
    function shouldPlay(event, link) {
        if (reduceMotion.matches || event.defaultPrevented) {
            return false;
        }
        if (event.detail === 0 || event.button !== 0) {
            return false; // keyboard activation, or not the main button
        }
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return false;
        }
        if (link.target && link.target !== "_self") {
            return false;
        }
        if (link.hasAttribute("download") || link.origin !== window.location.origin) {
            return false;
        }
        if (link.pathname === window.location.pathname && link.hash) {
            return false;
        }
        return true;
    }

    // Fetch the next page while the pointer is on its way, so it's ready
    var prefetched = {};
    function prefetch(event) {
        var link = event.target.closest && event.target.closest("a[href]");
        if (!link || prefetched[link.href] || link.origin !== window.location.origin ||
                !(roomOf(link) || link.classList.contains("art-sign"))) {
            return;
        }
        prefetched[link.href] = true;
        var hint = document.createElement("link");
        hint.rel = "prefetch";
        hint.href = link.href;
        document.head.appendChild(hint);
    }
    document.addEventListener("pointerover", prefetch, { passive: true });
    document.addEventListener("pointerdown", prefetch, { passive: true });

    // ======================================================================
    // 1. Name burst and the walking character (home page)
    // ======================================================================

    var nameText = document.querySelector(".hero-name .name-text");
    var sprite = document.querySelector(".hero-name .me");
    var spritePixels = null;

    // Read the sprite's first frame (12 x 16) straight from the image, so a
    // replacement sprite with the same layout works without code changes
    function loadSpritePixels() {
        var img = new Image();
        img.onload = function () {
            var c = document.createElement("canvas");
            c.width = 24;
            c.height = 16;
            var cx = c.getContext("2d");
            cx.drawImage(img, 0, 0, 24, 16);
            var data = cx.getImageData(0, 0, 12, 16).data;
            spritePixels = [];
            for (var y = 0; y < 16; y += 1) {
                for (var x = 0; x < 12; x += 1) {
                    var i = (y * 12 + x) * 4;
                    if (data[i + 3] > 128) {
                        spritePixels.push({ x: x, y: y, colour: "rgb(" + data[i] + "," + data[i + 1] + "," + data[i + 2] + ")" });
                    }
                }
            }
        };
        img.src = "media/sprite-me.svg";
    }

    function walk() {
        // Walk left from beside the name and back, then stand still
        // (stops after a few seconds, so nothing keeps moving on screen)
        var room = Math.max(0, Math.min(140, sprite.getBoundingClientRect().left - 16));
        sprite.style.setProperty("--walk", -room + "px");
        sprite.classList.remove("is-walking");
        void sprite.offsetWidth; // restart the animation
        sprite.classList.add("is-walking");
    }

    function burst(button) {
        var textRect = button.getBoundingClientRect();
        sprite.classList.remove("is-walking");
        sprite.classList.remove("is-hidden");
        sprite.style.visibility = "hidden";
        var target = sprite.getBoundingClientRect();
        var scale = target.width / 12;

        // Sample the name's letters into particles
        var style = window.getComputedStyle(button);
        var off = document.createElement("canvas");
        off.width = Math.ceil(textRect.width);
        off.height = Math.ceil(textRect.height);
        var oc = off.getContext("2d");
        oc.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
        if ("letterSpacing" in oc) {
            oc.letterSpacing = style.letterSpacing;
        }
        oc.textBaseline = "middle";
        oc.textAlign = "center";
        oc.fillText(button.textContent.trim().toUpperCase(), off.width / 2, off.height / 2);
        var data = oc.getImageData(0, 0, off.width, off.height).data;
        var step = 3;
        var bits = [];
        for (var y = 0; y < off.height; y += step) {
            for (var x = 0; x < off.width; x += step) {
                if (data[(y * off.width + x) * 4 + 3] > 120) {
                    var home = spritePixels[bits.length % spritePixels.length];
                    var angle = Math.random() * Math.PI * 2;
                    var dist = 30 + Math.random() * 90;
                    bits.push({
                        x0: textRect.left + x,
                        y0: textRect.top + y,
                        sx: textRect.left + x + Math.cos(angle) * dist,
                        sy: textRect.top + y + Math.sin(angle) * dist * 0.7,
                        tx: target.left + home.x * scale,
                        ty: target.top + home.y * scale,
                        colour: MAIN[Math.floor(Math.random() * MAIN.length)],
                        finalColour: home.colour,
                        size: 3 + Math.round(Math.random() * 2)
                    });
                }
            }
        }

        button.classList.add("is-bursting");
        var l = layer();
        var SCATTER = 300;
        var GATHER = 400;
        animate(SCATTER + GATHER, function (t, ms) {
            l.ctx.clearRect(0, 0, l.w, l.h);
            bits.forEach(function (b) {
                var x;
                var y;
                var size = b.size;
                var colour = b.colour;
                if (ms < SCATTER) {
                    // Scatter, with a little glitchy jitter
                    var p = ease(ms / SCATTER);
                    x = b.x0 + (b.sx - b.x0) * p + (Math.random() - 0.5) * 4;
                    y = b.y0 + (b.sy - b.y0) * p + (Math.random() - 0.5) * 4;
                } else {
                    // Pull back together into the character
                    var q = ease((ms - SCATTER) / GATHER);
                    x = b.sx + (b.tx - b.sx) * q + (Math.random() - 0.5) * 3 * (1 - q);
                    y = b.sy + (b.ty - b.sy) * q + (Math.random() - 0.5) * 3 * (1 - q);
                    size = b.size + (scale - b.size) * q;
                    if (q > 0.7) {
                        colour = b.finalColour;
                    }
                }
                l.ctx.fillStyle = colour;
                l.ctx.fillRect(Math.round(x), Math.round(y), size, size);
            });
        }, function () {
            l.canvas.remove();
            sprite.style.visibility = "";
            button.classList.remove("is-bursting");
            walk();
        });
    }

    if (nameText && sprite) {
        loadSpritePixels();

        // Upgrade the plain name to a button, now that it can do something
        var button = document.createElement("button");
        button.type = "button";
        button.className = "name-burst";
        button.innerHTML = nameText.innerHTML +
            "<span class=\"visually-hidden\"> (show my pixel character)</span>";
        nameText.replaceWith(button);

        button.addEventListener("click", function () {
            if (reduceMotion.matches || !spritePixels) {
                // No motion: the character just appears, standing still
                sprite.classList.remove("is-hidden", "is-walking");
                return;
            }
            burst(button);
        });
    }

    // ======================================================================
    // 2. Room pixel-fall (cards and room buttons)
    // ======================================================================

    function roomOf(link) {
        if (!link.matches(".card h3 a, a.button, a.preview-link")) {
            return null;
        }
        var el = link.closest("[class*='room-']");
        var match = el && el.className.match(/room-([a-z]+)/);
        if (!match) {
            return null;
        }
        var base = window.getComputedStyle(el).getPropertyValue("--room").trim();
        if (!/^#[0-9a-f]{6}$/i.test(base)) {
            return null;
        }
        return {
            shape: SHAPES[match[1]] || "square",
            // The room colour, two lighter tints and one darker shade
            palette: [base, mix(base, "#ffffff", 0.35), mix(base, "#ffffff", 0.6), mix(base, "#000000", 0.2)]
        };
    }

    // Small shapes fall while a paper-coloured veil fades in
    function pixelFall(room, ms, veilFrom, veilTo, done) {
        var l = layer();
        var count = Math.round(l.w / 14);
        var drops = [];
        for (var i = 0; i < count; i += 1) {
            drops.push({
                x: Math.random() * l.w,
                y: -Math.random() * l.h * 0.5,
                v: l.h * (0.9 + Math.random() * 0.8),
                size: 6 + Math.round(Math.random() * 5),
                colour: room.palette[i % room.palette.length]
            });
        }
        animate(ms, function (t) {
            l.ctx.clearRect(0, 0, l.w, l.h);
            l.ctx.globalAlpha = veilFrom + (veilTo - veilFrom) * t;
            l.ctx.fillStyle = "#f4f5f2";
            l.ctx.fillRect(0, 0, l.w, l.h);
            l.ctx.globalAlpha = 1;
            drops.forEach(function (d) {
                l.ctx.fillStyle = d.colour;
                drawShape(l.ctx, room.shape, d.x, d.y + d.v * t, d.size);
            });
        }, function () {
            if (done) {
                done(l);
            } else {
                l.canvas.remove();
            }
        });
    }

    // ======================================================================
    // 3. Art sign: letters fall, then the page wriggles away as worms
    // ======================================================================

    var PAGE_COLOURS = ["#163853", "#323b4c", "#4f6f68", "#9cada7", "#5d6573", "#1b5e8c", "#b5523b", "#875d0f"];

    function worms(done) {
        var l = layer();
        var list = [];
        var n = Math.round((l.w * l.h) / 14000);
        for (var i = 0; i < n; i += 1) {
            var x = Math.random() * l.w;
            var y = Math.random() * l.h;
            list.push({
                x: x,
                y: y,
                hx: x + (Math.random() - 0.5) * 60, // the hole it burrows into
                hy: y + (Math.random() - 0.5) * 60,
                width: 3 + Math.random() * 9,
                length: 20 + Math.random() * 50,
                phase: Math.random() * Math.PI * 2,
                colour: PAGE_COLOURS[i % PAGE_COLOURS.length]
            });
        }
        var main = document.querySelector("main");
        if (main) {
            main.style.transition = "opacity 250ms ease-out";
            main.style.opacity = "0";
        }
        animate(400, function (t, ms) {
            l.ctx.clearRect(0, 0, l.w, l.h);
            l.ctx.lineCap = "round";
            list.forEach(function (w) {
                var reach = Math.min(1, t * 1.25);
                var len = w.length * (1 - ease(reach)); // shrinks as it burrows
                // The hole
                l.ctx.fillStyle = "rgba(50, 40, 30," + (0.55 * Math.sin(Math.PI * t)) + ")";
                l.ctx.beginPath();
                l.ctx.ellipse(w.hx, w.hy, w.width * 0.9, w.width * 0.45, 0, 0, Math.PI * 2);
                l.ctx.fill();
                if (len < 1) {
                    return;
                }
                // The worm: a wiggly line heading for its hole
                var headX = w.x + (w.hx - w.x) * ease(reach);
                var headY = w.y + (w.hy - w.y) * ease(reach);
                var dx = w.hx - w.x || 1;
                var dy = w.hy - w.y;
                var d = Math.sqrt(dx * dx + dy * dy) || 1;
                l.ctx.strokeStyle = w.colour;
                l.ctx.lineWidth = w.width * (1 - 0.5 * t);
                l.ctx.beginPath();
                for (var s = 0; s <= 8; s += 1) {
                    var back = (s / 8) * len;
                    var wave = Math.sin(w.phase + s * 0.9 + ms / 40) * w.width * 0.8;
                    var px = headX - (dx / d) * back + (-dy / d) * wave;
                    var py = headY - (dy / d) * back + (dx / d) * wave;
                    l.ctx[s ? "lineTo" : "moveTo"](px, py);
                }
                l.ctx.stroke();
            });
        }, done);
    }

    function dropLetters(link) {
        var letters = link.querySelectorAll(".sign > span");
        Array.prototype.forEach.call(letters, function (letter, i) {
            letter.style.transitionDelay = (i * 8) + "ms";
            letter.style.setProperty("--fall-r", (Math.random() * 120 - 60) + "deg");
        });
        link.classList.add("is-falling");
    }

    // ======================================================================
    // Clicks
    // ======================================================================

    document.addEventListener("click", function (event) {
        var link = event.target.closest && event.target.closest("a[href]");
        if (!link || !shouldPlay(event, link)) {
            return;
        }

        if (link.classList.contains("art-sign")) {
            event.preventDefault();
            var gone = false;
            var go = function () {
                if (!gone) {
                    gone = true;
                    navigate(link.href, { kind: "art" });
                }
            };
            window.setTimeout(go, 600); // safety net
            dropLetters(link);
            window.setTimeout(function () {
                worms(go);
            }, 100);
            return;
        }

        var room = roomOf(link);
        if (room) {
            event.preventDefault();
            var went = false;
            var leave = function () {
                if (!went) {
                    went = true;
                    navigate(link.href, { kind: "room", room: room });
                }
            };
            window.setTimeout(leave, 450); // safety net
            pixelFall(room, 300, 0, 0.92, leave);
        }
    });

    // ======================================================================
    // Arriving from an animated click
    // ======================================================================

    var arrival = store();
    if (arrival && !reduceMotion.matches) {
        if (arrival.kind === "room" && arrival.room) {
            pixelFall(arrival.room, 180, 0.92, 0);
        } else if (arrival.kind === "art") {
            document.documentElement.classList.add("arrive-fade");
        }
    }

    // Back/forward cache: clear leftovers so the page is usable
    window.addEventListener("pageshow", function (event) {
        if (!event.persisted) {
            return;
        }
        document.querySelectorAll(".px-layer").forEach(function (el) {
            el.remove();
        });
        document.querySelectorAll(".art-sign.is-falling").forEach(function (el) {
            el.classList.remove("is-falling");
        });
        var main = document.querySelector("main");
        if (main) {
            main.style.opacity = "";
        }
    });
}());
