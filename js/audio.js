/* Audio pages: chapter buttons and no-download.

   - Chapter buttons ([data-seek], in seconds) jump the player to that
     time and play. They start hidden and only appear when this script
     runs, so without it there are no buttons that do nothing.
   - The chapter that is playing is marked with aria-current.
   - The player hides its download option and right-click menu. That only
     makes saving less obvious: anything a browser can play can be saved. */

(function () {
    "use strict";

    document.querySelectorAll(".listen").forEach(function (box) {
        var audio = box.querySelector("audio");
        var list = box.querySelector(".chapters");
        if (!audio) {
            return;
        }

        audio.addEventListener("contextmenu", function (event) {
            event.preventDefault();
        });

        if (!list) {
            return;
        }
        var buttons = Array.prototype.slice.call(list.querySelectorAll("[data-seek]"));
        list.hidden = false;

        function mark() {
            var now = audio.currentTime;
            var current = null;
            buttons.forEach(function (b) {
                if (now >= Number(b.dataset.seek)) {
                    current = b;
                }
            });
            buttons.forEach(function (b) {
                if (b === current && (now > 0 || !audio.paused)) {
                    b.setAttribute("aria-current", "true");
                } else {
                    b.removeAttribute("aria-current");
                }
            });
        }

        buttons.forEach(function (b) {
            b.addEventListener("click", function () {
                audio.currentTime = Number(b.dataset.seek);
                var playing = audio.play();
                if (playing && playing.catch) {
                    playing.catch(function () {});
                }
                mark();
            });
        });

        audio.addEventListener("timeupdate", mark);
        audio.addEventListener("seeked", mark);
    });
}());
