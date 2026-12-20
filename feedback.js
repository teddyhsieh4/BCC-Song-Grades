/* Feedback link and form.
   Adds a "Feedback?" link to the page footer. It opens a form in a pop-up box,
   so the visitor stays on the page. Notes go to a small Google Apps Script web
   app in Teddy's Google account, which adds a row to a private Google Sheet.
   The script can only add rows. Nobody can read the Sheet through it, and the
   Sheet's own address never goes in this repo. Script code and setup steps:
   docs/feedback/. */
(function () {
  // The web app address from Apps Script (Deploy > Manage deployments). It starts
  // with https://script.google.com/macros/s/ and ends with /exec.
  // While this is empty, the Feedback link stays hidden.
  var FEEDBACK_URL = "https://script.google.com/macros/s/AKfycbzxW8YPETcGxurOKadekR0XwCJ3JnZn708rzqJFFDDpvCXWLRae6CpLS6NQyEN6eO2e/exec";

  // Keep this list the same as REASONS in docs/feedback/feedback-apps-script.gs.
  var REASONS = [
    "Something looks broken",
    "A song's grade or report",
    "Song details are wrong (writer, CCLI, year)",
    "Idea for the site",
    "Other"
  ];
  var SONG_REASON = "A song's grade or report";
  var MAX = { name: 100, email: 200, message: 2000 };

  function urlReady() {
    return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(FEEDBACK_URL);
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] === true) node.setAttribute(k, "");
        else if (attrs[k] !== false && attrs[k] != null) node.setAttribute(k, attrs[k]);
      });
    }
    if (text) node.textContent = text;
    return node;
  }

  function pageName() {
    var file = location.pathname.split("/").pop();
    return file || "index.html";
  }

  function songId() {
    if (pageName() !== "song.html") return "";
    try { return new URLSearchParams(location.search).get("id") || ""; } catch (e) { return ""; }
  }

  function device() {
    var small = window.matchMedia && matchMedia("(max-width: 700px)").matches;
    return small ? "phone" : "computer";
  }

  function setup() {
    if (!urlReady()) return;
    var footer = document.querySelector("body > footer");
    if (!footer) return;

    var line = el("p", { "class": "fb-line" });
    var openBtn = el("button", { type: "button", "class": "fb-open", "aria-haspopup": "dialog", "aria-controls": "feedback-box" }, "Feedback?");
    line.appendChild(openBtn);
    footer.appendChild(line);

    var root = el("div", { "class": "dialog-root", id: "feedback-box", hidden: true });
    var backdrop = el("div", { "class": "dialog-backdrop" });
    var panel = el("div", { "class": "dialog fb-dialog", role: "dialog", "aria-modal": "true", "aria-labelledby": "fb-title", tabindex: "-1" });
    var head = el("div", { "class": "dialog-head" });
    head.appendChild(el("h2", { id: "fb-title" }, "Send feedback"));
    var closeX = el("button", { type: "button", "class": "dialog-close", "aria-label": "Close" }, "×");
    head.appendChild(closeX);
    panel.appendChild(head);

    var form = el("form", { "class": "fb-form", novalidate: true });
    form.appendChild(el("p", { "class": "lede" }, "Teddy reads every note. Add your email if you would like a reply."));

    function field(labelText, input, hint) {
      var wrap = el("div", { "class": "fb-field" });
      var label = el("label", { "for": input.id }, labelText);
      wrap.appendChild(label);
      if (hint) wrap.appendChild(el("span", { "class": "fb-hint" }, hint));
      wrap.appendChild(input);
      form.appendChild(wrap);
      return input;
    }

    var reason = el("select", { id: "fb-reason", name: "reason" });
    REASONS.forEach(function (r) { reason.appendChild(el("option", { value: r }, r)); });
    field("What is it about?", reason);

    var message = field("Your note", el("textarea", { id: "fb-message", name: "message", rows: "5", maxlength: String(MAX.message), required: true }));
    var name = field("Your name", el("input", { id: "fb-name", name: "name", type: "text", autocomplete: "name", maxlength: String(MAX.name), required: true }));
    var email = field("Email (optional)", el("input", { id: "fb-email", name: "email", type: "email", autocomplete: "email", maxlength: String(MAX.email) }), "Only if you would like a reply.");

    // Trap field. People never see it; form-filling bots often fill it in.
    // Its name and label avoid words (website, url, name, email) that browser
    // autofill and password managers look for, so a person's autofill skips it.
    var trapWrap = el("div", { "class": "fb-trap", "aria-hidden": "true" });
    trapWrap.appendChild(el("label", { "for": "fb-hp" }, "Leave this empty"));
    var trap = el("input", { id: "fb-hp", name: "fb_hp", type: "text", tabindex: "-1", autocomplete: "off", "data-lpignore": "true", "data-1p-ignore": "true" });
    trapWrap.appendChild(trap);
    form.appendChild(trapWrap);

    form.appendChild(el("p", { "class": "fb-hint fb-sent-with" }, "The page you are on and whether you are on a phone or computer are sent with your note."));

    var status = el("p", { "class": "fb-status", role: "status", "aria-live": "polite" });
    form.appendChild(status);

    var actions = el("div", { "class": "fb-actions" });
    var sendBtn = el("button", { type: "submit", "class": "fb-send" }, "Send");
    var cancelBtn = el("button", { type: "button", "class": "linkbtn" }, "Cancel");
    actions.appendChild(sendBtn);
    actions.appendChild(cancelBtn);
    form.appendChild(actions);
    panel.appendChild(form);

    var done = el("div", { "class": "fb-done", hidden: true });
    done.appendChild(el("p", { "class": "lede" }, "Thank you. Your note was sent."));
    var doneClose = el("button", { type: "button", "class": "linkbtn" }, "Close");
    done.appendChild(doneClose);
    panel.appendChild(done);

    root.appendChild(backdrop);
    root.appendChild(panel);
    document.body.appendChild(root);

    var openedAt = 0;
    var sending = false;
    var requestId = 0; // Bumped on every open and close, so a late answer to an old send is ignored.

    function resetSend() {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = "Send";
    }

    function open() {
      // Never open over the password screen.
      if (!document.documentElement.classList.contains("unlocked")) return;
      requestId++;
      resetSend();
      trap.value = "";
      form.hidden = false;
      done.hidden = true;
      status.textContent = "";
      if (songId()) reason.value = SONG_REASON;
      openedAt = Date.now();
      root.hidden = false;
      document.body.classList.add("dialog-open");
      openBtn.setAttribute("aria-expanded", "true");
      reason.focus();
    }

    function close() {
      if (root.hidden) return;
      requestId++;
      resetSend();
      root.hidden = true;
      // Another pop-up (such as the family labels on Insights) may still be open.
      if (!document.querySelector(".dialog-root:not([hidden])")) document.body.classList.remove("dialog-open");
      openBtn.setAttribute("aria-expanded", "false");
      openBtn.focus();
    }

    function focusables() {
      return Array.prototype.filter.call(
        panel.querySelectorAll("button, select, textarea, input:not([tabindex='-1'])"),
        function (n) { return !n.disabled && n.offsetParent !== null; }
      );
    }

    openBtn.addEventListener("click", open);
    closeX.addEventListener("click", close);
    cancelBtn.addEventListener("click", close);
    doneClose.addEventListener("click", close);
    backdrop.addEventListener("click", close);
    // Listens before the page's other key handlers, so Escape closes only this box
    // and not a pop-up underneath it.
    window.addEventListener("keydown", function (e) {
      if (root.hidden) return;
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      // Keep Tab inside the box while it is open.
      var list = focusables();
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      if (!panel.contains(document.activeElement)) {
        e.preventDefault(); (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }, true);

    function fail(text) {
      resetSend();
      status.textContent = text || "The note did not send. Please try again in a minute.";
      status.className = "fb-status fb-err";
      sendBtn.focus();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      status.className = "fb-status";
      var msg = message.value.trim();
      var who = name.value.trim();
      var mail = email.value.trim();
      if (!msg) { status.textContent = "Please write a note."; status.className = "fb-status fb-err"; message.focus(); return; }
      if (!who) { status.textContent = "Please add your name."; status.className = "fb-status fb-err"; name.focus(); return; }
      if (mail && !email.checkValidity()) { status.textContent = "That email address does not look right."; status.className = "fb-status fb-err"; email.focus(); return; }

      sending = true;
      sendBtn.disabled = true;
      sendBtn.textContent = "Sending…";
      status.textContent = "";
      // The focused Send button is now disabled; keep focus inside the box.
      panel.focus();
      var thisRequest = requestId;

      var payload = {
        reason: reason.value,
        message: msg.slice(0, MAX.message),
        name: who.slice(0, MAX.name),
        email: mail.slice(0, MAX.email),
        page: pageName(),
        songId: songId(),
        device: device(),
        trap: trap.value,
        elapsed: Date.now() - openedAt
      };

      // A plain-text body keeps this a "simple" request, which Apps Script accepts
      // from another site without extra setup.
      fetch(FEEDBACK_URL, { method: "POST", body: JSON.stringify(payload) })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (thisRequest !== requestId) return; // The box was closed or reopened meanwhile.
          if (!data || !data.ok) {
            fail(data && data.error === "busy" ? "The form has taken as many notes as it can today. Please try again tomorrow." : null);
            return;
          }
          resetSend();
          message.value = "";
          form.hidden = true;
          done.hidden = false;
          doneClose.focus();
        })
        .catch(function () { if (thisRequest === requestId) fail(); });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
})();
