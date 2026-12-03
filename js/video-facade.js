/* Click-to-play YouTube: the page shows a light preview, and only
   loads the YouTube player (and its scripts) when someone presses play.
   Uses youtube-nocookie.com, YouTube's privacy-enhanced player. */

(function () {
    "use strict";

    var facades = document.querySelectorAll(".video-facade[data-youtube]");

    Array.prototype.forEach.call(facades, function (facade) {
        facade.addEventListener("click", function (event) {
            event.preventDefault();

            var iframe = document.createElement("iframe");
            iframe.src = "https://www.youtube-nocookie.com/embed/" + facade.dataset.youtube + "?autoplay=1";
            iframe.title = facade.dataset.title;
            iframe.width = "560";
            iframe.height = "315";
            iframe.allow = "autoplay; encrypted-media; picture-in-picture";
            iframe.allowFullscreen = true;

            facade.replaceWith(iframe);
            iframe.focus();
        });
    });
}());
