/* Work page filter: real toggle buttons (aria-pressed) that show
   only the projects with a matching data-tags value.
   Without JavaScript the filter stays hidden and every project shows. */

(function () {
    "use strict";

    var filter = document.querySelector(".filter");
    if (!filter) {
        return;
    }

    var buttons = Array.prototype.slice.call(filter.querySelectorAll("button"));
    var projects = Array.prototype.slice.call(document.querySelectorAll(".project[data-tags]"));
    var count = filter.querySelector(".filter-count");

    function apply(tag) {
        var shown = 0;

        buttons.forEach(function (button) {
            button.setAttribute("aria-pressed", String(button.dataset.filter === tag));
        });

        projects.forEach(function (project) {
            var match = tag === "all" || project.dataset.tags.split(" ").indexOf(tag) !== -1;
            project.hidden = !match;
            if (match) {
                shown += 1;
            }
        });

        // Read out by screen readers (aria-live in the HTML)
        count.textContent = "Showing " + shown + " of " + projects.length + " projects";
    }

    buttons.forEach(function (button) {
        button.addEventListener("click", function () {
            apply(button.dataset.filter);
        });
    });

    filter.hidden = false;
    apply("all");
}());
