/* Contact form: checks each field, shows clear errors, then opens
   the visitor's email app with the message filled in.

   - Errors use the error colour, an icon and text (never colour alone).
   - Invalid fields get aria-invalid="true"; each message is linked to
     its field with aria-describedby (set in the HTML).
   - Fields are checked when you leave them, then again as you type to
     fix them, and all together when you press Send.
   - The summary of errors is in a role="alert" region, so screen
     readers say it aloud; the success message uses role="status".
   - Without JavaScript the form can't send, so it stays hidden
     (the HTML shows the email address instead) and only appears here. */

(function () {
    "use strict";

    var form = document.querySelector(".contact-form");
    if (!form) {
        return;
    }

    var EMAIL_TO = "mtdunne01@gmail.com";
    var errorSummary = document.getElementById("form-errors");
    var successBox = document.getElementById("form-success");

    // Our own messages replace the browser's pop-ups
    form.noValidate = true;
    form.hidden = false;

    var fields = {
        name: {
            input: form.elements.name,
            check: function (value) {
                return value ? "" : "Enter your name.";
            }
        },
        email: {
            input: form.elements.email,
            check: function (value) {
                if (!value) {
                    return "Enter your email address.";
                }
                // Something@something.something, no spaces
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                    return "Enter an email address like name@example.com.";
                }
                return "";
            }
        },
        message: {
            input: form.elements.message,
            check: function (value) {
                if (!value) {
                    return "Write a message.";
                }
                if (value.length < 10) {
                    return "Your message needs at least 10 characters.";
                }
                return "";
            }
        }
    };

    // Shows or clears one field's error. Returns true if the field is valid.
    function validate(key) {
        var field = fields[key];
        var message = field.check(field.input.value.trim());
        var errorEl = document.getElementById(key + "-error");

        errorEl.textContent = message;
        if (message) {
            field.input.setAttribute("aria-invalid", "true");
        } else {
            field.input.removeAttribute("aria-invalid");
        }
        return !message;
    }

    Object.keys(fields).forEach(function (key) {
        var input = fields[key].input;

        // Check when the visitor leaves a field they have typed in
        input.addEventListener("blur", function () {
            if (input.value.trim() !== "" || input.dataset.touched) {
                input.dataset.touched = "true";
                validate(key);
            }
        });

        // Once a field has been checked, re-check as they type,
        // so the error clears the moment it's fixed
        input.addEventListener("input", function () {
            if (input.dataset.touched) {
                validate(key);
            }
            successBox.textContent = "";
        });
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        successBox.textContent = "";

        var invalid = Object.keys(fields).filter(function (key) {
            fields[key].input.dataset.touched = "true";
            return !validate(key);
        });

        if (invalid.length) {
            showErrors(invalid);
            fields[invalid[0]].input.focus();
            return;
        }

        errorSummary.textContent = "";
        errorSummary.className = "form-status";

        var name = fields.name.input.value.trim();
        var subject = "Portfolio message from " + name;
        var body = fields.message.input.value.trim() +
            "\n\n" + name + "\n" + fields.email.input.value.trim();

        window.location.href = "mailto:" + EMAIL_TO +
            "?subject=" + encodeURIComponent(subject) +
            "&body=" + encodeURIComponent(body);

        successBox.className = "form-status is-success";
        successBox.innerHTML = "<p>✓ Thanks, " + escapeHtml(name) +
            ". Your email app should now open with your message ready to send. " +
            "If it doesn't, email me at <a href=\"mailto:" + EMAIL_TO + "\">" + EMAIL_TO + "</a>.</p>";
    });

    // Lists every error, each linking to its field
    function showErrors(keys) {
        var items = keys.map(function (key) {
            var text = document.getElementById(key + "-error").textContent;
            return "<li><a href=\"#" + key + "\">" + escapeHtml(text) + "</a></li>";
        }).join("");

        errorSummary.className = "form-status is-error";
        errorSummary.innerHTML = "<p>⚠ Please fix " +
            (keys.length === 1 ? "1 thing" : keys.length + " things") +
            " before sending:</p><ul>" + items + "</ul>";
    }

    function escapeHtml(text) {
        return text.replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
        });
    }
}());
