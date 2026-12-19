/* Playful layer. Three effects, one set of rules.

   1. Name dissolve (home page): the whole screen "snow crashes" into big
      pixel blocks in the full site palette, then the blocks clear and some
      of them fly together into a small pixel character of me, which walks
      for a few seconds on the left. ~0.8s.
   2. Room dissolve: project cards and section buttons play the same
      dissolve, lighter: smaller blocks in that room's colours and shape,
      fewer of them, shorter, and the next page clears the rest. ~0.45s.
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

    // The site's full palette, as in the original snow-crash dissolve
    var MAIN = ["#163853", "#4f6f68", "#b5523b", "#875d0f", "#2f7480",
        "#5f6368", "#c2410c", "#5f6400", "#7a3b6e", "#9cada7", "#1b5e8c"];

    // The calmer earthy set (matches the header border), for section
    // buttons that don't belong to a room
    var EARTH = ["#4f6f68", "#163853", "#5f6368", "#875d0f", "#b5523b"];

    // Each room's shape, so rooms are told apart without colour.
    // Matches the shape markers in the stylesheet.
    var SHAPES = {
        hotel: "square", podcast: "circle", video: "triangle", aran: "diamond",
        maze: "cross", gone: "star", yikes: "hexagon", pubs: "pentagon",
        vinted: "vee", supermacs: "sail", sound: "plate", essay: "pause"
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

    // A screen-sized grid of cells in random order
    function grid(w, h, size) {
        var cols = Math.ceil(w / size);
        var rows = Math.ceil(h / size);
        var cells = [];
        var i;
        for (i = 0; i < cols * rows; i += 1) {
            cells.push({ x: (i % cols) * size, y: Math.floor(i / cols) * size });
        }
        for (i = cells.length - 1; i > 0; i -= 1) {
            var j = Math.floor(Math.random() * (i + 1));
            var swap = cells[i];
            cells[i] = cells[j];
            cells[j] = swap;
        }
        return cells;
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
        } else if (shape === "pause") {
            // Two bars, matching the video essay room's clip-path
            ctx.rect(x, y, size * 0.38, size);
            ctx.rect(x + size * 0.62, y, size * 0.38, size);
        } else if (shape === "plate") {
            // A dinner plate seen from the side, matching the sound room's clip-path
            ctx.ellipse(cx, cy, r, r * 0.64, 0, 0, Math.PI * 2);
        } else if (shape === "sail") {
            // A sail over a hull, matching the Supermac's room's clip-path
            ctx.moveTo(x + size * 0.4, y);
            ctx.lineTo(x + size * 0.9, y + size * 0.66);
            ctx.lineTo(x, y + size * 0.66);
            ctx.closePath();
            ctx.moveTo(x, y + size * 0.74);
            ctx.lineTo(x + size, y + size * 0.74);
            ctx.lineTo(x + size * 0.82, y + size);
            ctx.lineTo(x + size * 0.18, y + size);
        } else if (shape === "vee") {
            // A V, matching the Vinted room's clip-path
            ctx.moveTo(x, y);
            ctx.lineTo(x + size * 0.32, y);
            ctx.lineTo(cx, y + size * 0.58);
            ctx.lineTo(x + size * 0.68, y);
            ctx.lineTo(x + size, y);
            ctx.lineTo(x + size * 0.62, y + size);
            ctx.lineTo(x + size * 0.38, y + size);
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
        // Walk right along my name and back to the left, then stand still
        // (stops after a few seconds, so nothing keeps moving on screen)
        var room = Math.max(40, Math.min(160, sprite.parentNode.getBoundingClientRect().width * 0.3));
        sprite.style.setProperty("--walk", room + "px");
        sprite.classList.remove("is-walking");
        void sprite.offsetWidth; // restart the animation
        sprite.classList.add("is-walking");
    }

    // The full snow-crash dissolve: blocks fill the screen, then clear while
    // some of them fly together into the character
    function burst(button) {
        sprite.classList.remove("is-walking");
        sprite.classList.remove("is-hidden");
        sprite.style.visibility = "hidden";
        var target = sprite.getBoundingClientRect();
        var scale = target.width / 12;

        var l = layer();
        var size = Math.max(24, Math.round(Math.min(l.w, l.h) / 14));
        var cells = grid(l.w, l.h, size);
        cells.forEach(function (c) {
            c.colour = MAIN[Math.floor(Math.random() * MAIN.length)];
            c.glitch = Math.random() < 0.08 ? (Math.random() - 0.5) * size : 0;
        });
        // One flying block per pixel of the character
        var flyers = spritePixels.map(function (px, i) {
            var from = cells[i % cells.length];
            return {
                x0: from.x, y0: from.y, colour: from.colour, finalColour: px.colour,
                tx: target.left + px.x * scale, ty: target.top + px.y * scale,
                delay: Math.random() * 0.25
            };
        });
        var rest = cells.slice(flyers.length);

        button.classList.add("is-bursting");
        var COVER = 330;
        var GATHER = 470;
        animate(COVER + GATHER, function (t, ms) {
            var ctx = l.ctx;
            ctx.clearRect(0, 0, l.w, l.h);
            if (ms < COVER) {
                // Blocks crash in, in random order, a few of them glitching sideways
                var shown = Math.round(cells.length * ease(ms / COVER));
                for (var i = 0; i < shown; i += 1) {
                    var c = cells[i];
                    ctx.fillStyle = c.colour;
                    ctx.fillRect(c.x + (i > shown - 30 ? c.glitch : 0), c.y, size, size);
                }
                return;
            }
            var g = (ms - COVER) / GATHER;
            // The rest clear away in random order over the first 70%
            var left = Math.round(rest.length * (1 - Math.min(1, g / 0.7)));
            for (var k = 0; k < left; k += 1) {
                ctx.fillStyle = rest[k].colour;
                ctx.fillRect(rest[k].x, rest[k].y, size, size);
            }
            // The flyers shrink and pull together into the character
            flyers.forEach(function (f) {
                var q = ease(Math.max(0, Math.min(1, (g - f.delay) / (1 - f.delay))));
                var s2 = size + (scale - size) * q;
                ctx.fillStyle = q > 0.6 ? f.finalColour : f.colour;
                ctx.fillRect(Math.round(f.x0 + (f.tx - f.x0) * q), Math.round(f.y0 + (f.ty - f.y0) * q), s2, s2);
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
        // The i's dot becomes a little cluster of pixels: the hint that the
        // name does something. The label is what screen readers hear.
        button.setAttribute("aria-label", "Mikey Dunne \u2014 play intro");
        var dot = "<span class=\"px-dot\" aria-hidden=\"true\">" +
            ["#c2410c", "#1b5e8c", "#5f6400", "#7a3b6e"].map(function (c, i) {
                return "<i style=\"--c:" + c + ";--d:" + (-i * 0.6) + "s\"></i>";
            }).join("") + "</span>";
        button.innerHTML = nameText.textContent.replace("i", "<span class=\"i-dot\">i" + dot + "</span>");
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
    // 2. Room dissolve (cards and section buttons)
    // ======================================================================

    function roomOf(link) {
        if (!link.matches(".card h3 a, a.button, a.preview-link")) {
            return null;
        }
        var el = link.closest("[class*='room-']");
        var match = el && el.className.match(/room-([a-z]+)/);
        var base = match && window.getComputedStyle(el).getPropertyValue("--room").trim();
        if (!base || !/^#[0-9a-f]{6}$/i.test(base)) {
            // A section button outside any room: the calm earthy colours
            return { shape: "square", palette: EARTH };
        }
        return {
            shape: SHAPES[match[1]] || "square",
            // The room colour, two lighter tints and one darker shade
            palette: [base, mix(base, "#ffffff", 0.35), mix(base, "#ffffff", 0.6), mix(base, "#000000", 0.2)]
        };
    }

    // The lighter dissolve: smaller blocks in the room's shape and colours,
    // only about 40% of the screen, over a paper-coloured veil.
    // Leaving, blocks crash in; arriving, the same pattern clears away.
    function roomDissolve(room, ms, leaving, done) {
        var l = layer();
        var size = Math.max(10, Math.round(Math.min(l.w, l.h) / 36));
        var cells = grid(l.w, l.h, size).filter(function () {
            return Math.random() < 0.4;
        });
        cells.forEach(function (c, i) {
            c.colour = room.palette[i % room.palette.length];
        });
        animate(ms, function (t) {
            var p = leaving ? ease(t) : 1 - t;
            var ctx = l.ctx;
            ctx.clearRect(0, 0, l.w, l.h);
            ctx.globalAlpha = 0.92 * p;
            ctx.fillStyle = "#f4f5f2";
            ctx.fillRect(0, 0, l.w, l.h);
            ctx.globalAlpha = 1;
            var shown = Math.round(cells.length * p);
            for (var i = 0; i < shown; i += 1) {
                ctx.fillStyle = cells[i].colour;
                drawShape(ctx, room.shape, cells[i].x + 1, cells[i].y + 1, size - 2);
            }
        }, function () {
            if (done) {
                done();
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
            window.setTimeout(leave, 420); // safety net
            roomDissolve(room, 260, true, leave);
        }
    });

    // ======================================================================
    // Arriving from an animated click
    // ======================================================================

    var arrival = store();
    if (arrival && !reduceMotion.matches) {
        if (arrival.kind === "room" && arrival.room) {
            roomDissolve(arrival.room, 170, false);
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
