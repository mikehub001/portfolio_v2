/* Playful layer: the pixel me runs toward what you clicked, the screen
   breaks into coloured pixel blocks, and the next page assembles.

   Rules it never breaks:
   - Links stay ordinary links. Without this script, or if it fails,
     everything navigates normally.
   - Only mouse and touch clicks get the effect. Keyboard activation
     (Enter on a focused link) navigates instantly, exactly as before.
   - prefers-reduced-motion: no running, no dissolve, instant navigation.
   - Ctrl/Cmd/Shift clicks, middle clicks, new-tab and external links
     are left alone.
   - Timing: run 120ms + dissolve 180ms here + assemble 140ms on the
     next page = 440ms of animation, leaving room for the page to load
     inside the 600ms budget. */

(function () {
    "use strict";

    var RUN_MS = 120;
    var COVER_MS = 180;
    var REVEAL_MS = 140;
    var FLAG = "px-arrive";

    // Room and brand colours from the stylesheet, so the blocks match the site
    var COLOURS = ["#163853", "#4f6f68", "#b5523b", "#875d0f", "#2f7480",
        "#5f6368", "#c2410c", "#5f6400", "#7a3b6e", "#9cada7", "#1b5e8c"];

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function storage(action, value) {
        try {
            if (action === "set") {
                sessionStorage.setItem(FLAG, value);
            } else if (action === "get") {
                return sessionStorage.getItem(FLAG);
            } else {
                sessionStorage.removeItem(FLAG);
            }
        } catch (err) {
            // Storage blocked (private mode): the effect just doesn't carry over
        }
        return null;
    }

    // ---------- Pixel blocks on a canvas laid over the page ----------

    function makeLayer() {
        var canvas = document.createElement("canvas");
        var ratio = window.devicePixelRatio || 1;
        var width = window.innerWidth;
        var height = window.innerHeight;
        var block = Math.max(24, Math.round(Math.min(width, height) / 14));
        var cols = Math.ceil(width / block);
        var rows = Math.ceil(height / block);
        var cells = [];
        var i;

        canvas.className = "px-layer";
        canvas.setAttribute("aria-hidden", "true");
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        document.body.appendChild(canvas);

        var ctx = canvas.getContext("2d");
        ctx.scale(ratio, ratio);

        for (i = 0; i < cols * rows; i += 1) {
            cells.push({
                x: (i % cols) * block,
                y: Math.floor(i / cols) * block,
                colour: COLOURS[Math.floor(Math.random() * COLOURS.length)]
            });
        }
        // Shuffle so blocks appear in a random order
        for (i = cells.length - 1; i > 0; i -= 1) {
            var j = Math.floor(Math.random() * (i + 1));
            var swap = cells[i];
            cells[i] = cells[j];
            cells[j] = swap;
        }

        return { canvas: canvas, ctx: ctx, cells: cells, block: block };
    }

    // Calls step(progress 0..1) every frame for `ms`, then done()
    function animate(ms, step, done) {
        var start = null;
        function frame(now) {
            if (start === null) {
                start = now;
            }
            var progress = Math.min(1, (now - start) / ms);
            step(progress);
            if (progress < 1) {
                window.requestAnimationFrame(frame);
            } else if (done) {
                done();
            }
        }
        window.requestAnimationFrame(frame);
    }

    // Leaving: blocks fill the screen
    function cover(done) {
        var layer = makeLayer();
        var drawn = 0;
        animate(COVER_MS, function (progress) {
            var target = Math.round(progress * layer.cells.length);
            for (; drawn < target; drawn += 1) {
                var cell = layer.cells[drawn];
                layer.ctx.fillStyle = cell.colour;
                layer.ctx.fillRect(cell.x, cell.y, layer.block, layer.block);
            }
        }, done);
    }

    // Arriving: the screen starts covered and blocks fall away
    function reveal() {
        var layer = makeLayer();
        layer.cells.forEach(function (cell) {
            layer.ctx.fillStyle = cell.colour;
            layer.ctx.fillRect(cell.x, cell.y, layer.block, layer.block);
        });
        var cleared = 0;
        animate(REVEAL_MS, function (progress) {
            var target = Math.round(progress * layer.cells.length);
            for (; cleared < target; cleared += 1) {
                var cell = layer.cells[cleared];
                layer.ctx.clearRect(cell.x, cell.y, layer.block, layer.block);
            }
        }, function () {
            layer.canvas.remove();
        });
    }

    // ---------- The pixel me runs a few steps toward the target ----------

    function run(sprite, target, done) {
        var from = sprite.getBoundingClientRect();
        var to = target.getBoundingClientRect();
        var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
        var step = Math.max(-96, Math.min(96, dx)); // "a few steps", never across the page

        sprite.classList.add("is-running");
        sprite.style.setProperty("--run-x", step + "px");
        sprite.style.setProperty("--face", step < 0 ? "-1" : "1");
        window.setTimeout(done, RUN_MS);
    }

    // ---------- Which clicks get the effect ----------

    function shouldPlay(event, link) {
        if (reduceMotion.matches || event.defaultPrevented) {
            return false;
        }
        // Keyboard-activated clicks report detail 0: leave them alone
        if (event.detail === 0 || event.button !== 0) {
            return false;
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
        // Same page, different #anchor: just scroll
        if (link.pathname === window.location.pathname && link.hash) {
            return false;
        }
        return true;
    }

    document.addEventListener("click", function (event) {
        var link = event.target.closest && event.target.closest("a.logo, a[data-play], .card h3 a");
        if (!link || !shouldPlay(event, link)) {
            return;
        }

        event.preventDefault();
        var href = link.href;
        var went = false;
        function go() {
            if (!went) {
                went = true;
                storage("set", "1");
                window.location.href = href;
            }
        }
        // Safety net: never hold the visitor up for more than 400ms
        window.setTimeout(go, 400);

        var sprite = document.querySelector(".me");
        if (sprite) {
            run(sprite, link, function () {
                cover(go);
            });
        } else {
            cover(go);
        }
    });

    // Fetch the next page while the pointer is on its way or pressing,
    // so it has already arrived by the time the dissolve finishes
    var prefetched = {};
    function prefetch(event) {
        var link = event.target.closest && event.target.closest("a.logo, a[data-play], .card h3 a");
        if (!link || prefetched[link.href] || reduceMotion.matches || link.origin !== window.location.origin) {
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

    // Arriving from an animated click: assemble the page
    if (storage("get")) {
        storage("remove");
        if (!reduceMotion.matches) {
            reveal();
        }
    }

    // Back/forward cache: clear any leftover blocks and reset the sprite
    window.addEventListener("pageshow", function (event) {
        if (event.persisted) {
            document.querySelectorAll(".px-layer").forEach(function (layer) {
                layer.remove();
            });
            var sprite = document.querySelector(".me");
            if (sprite) {
                sprite.classList.remove("is-running");
                sprite.style.removeProperty("--run-x");
            }
        }
    });
}());
