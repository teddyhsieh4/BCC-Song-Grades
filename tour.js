/* First-visit tour.
   The first time someone opens the home page (Search) after the password screen,
   a welcome box offers a short tour. The tour dims the page and points at the
   real search box, grade filter, sort menu, the Songs tab, the page links, and
   the light / dark switch, one at a time. Someone who first lands on another page (for example a
   song link that was texted to them) gets a small "New here?" line at the bottom
   instead, so they can read that page first.
   Skip or Done is saved on this device (localStorage), like the dark mode choice.
   Nothing is sent anywhere. A new device, another browser, a private window, or
   cleared browser data shows it once more. "Take the tour" at the bottom of every
   page plays it again. Raise TOUR_VERSION after a big change to the tour so
   everyone sees the new one once. */
(function () {
  var KEY = "bcc-song-grades-tour";
  var TOUR_VERSION = 1;
  var START_PARAM = "tour";

  var STOPS = [
    { find: "#q", title: "Search",
      text: "Type a title, a writer, a CCLI number, or a word from a report. Matching songs show up right below." },
    { find: "#status", title: "Filter by grade",
      text: "Show only the songs with one grade, such as Strong or Avoid." },
    { find: "#sort", title: "Sort the list",
      text: "Put the most sung songs first, the lowest grades first, or the songs we have not sung in a while." },
    { find: 'header.site nav a[href="songs.html"]', title: "Every song", top: true,
      text: "Songs lists every song with its grade. Tap a song for its full report, its five scores, and when we last sang it." },
    { find: "header.site nav", title: "Other pages", top: true,
      text: "Rubric explains how songs are graded. Insights shows what we sing in charts. CCLI explains how the church’s song license works." },
    { find: "header.site .theme-toggle", title: "Light or dark", top: true,
      text: "Switch between light and dark here. To see this tour again, tap Take the tour at the bottom of any page." }
  ];

  var root = document.documentElement;

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] === true) node.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) node.setAttribute(k, attrs[k]);
    });
    if (text != null) node.textContent = text;
    return node;
  }

  function seen() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || "null");
      return !!(saved && saved.v >= TOUR_VERSION);
    } catch (e) { return false; }
  }

  // status is "done" or "skipped". Only the version and the status are kept.
  function remember(status) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: TOUR_VERSION, status: status })); } catch (e) {}
  }

  function unlocked() { return root.classList.contains("unlocked"); }
  // The tour runs on the home page only. Songs (songs.html) shares its search box but gets the "New here?" line.
  function onCatalog() { return !!document.querySelector("main.home") && !!document.getElementById("q"); }
  function catalogTourLink() { return "index.html?" + START_PARAM + "=1"; }

  function askedToStart() {
    try { return new URLSearchParams(location.search).get(START_PARAM) === "1"; } catch (e) { return false; }
  }

  // Takes ?tour=1 off the address, so reloading or sharing the page does not start it again.
  function clearStartParam() {
    try {
      var params = new URLSearchParams(location.search);
      params.delete(START_PARAM);
      var q = params.toString();
      history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash);
    } catch (e) {}
  }

  function anyDialogOpen() { return !!document.querySelector(".dialog-root:not([hidden])"); }

  /* Keeps Tab inside a box and sends Escape to onEscape. Listens before the page's
     own key handlers, so Escape closes only the tour. Returns a function that stops it. */
  function holdKeys(box, onEscape, onArrow) {
    function handler(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onEscape(); return; }
      if (onArrow && (e.key === "ArrowRight" || e.key === "ArrowLeft") && box.contains(document.activeElement)) {
        e.preventDefault(); onArrow(e.key === "ArrowRight" ? 1 : -1); return;
      }
      if (e.key !== "Tab") return;
      var list = Array.prototype.filter.call(box.querySelectorAll("button, a[href]"), function (n) {
        return !n.disabled && n.offsetParent !== null;
      });
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (!box.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    window.addEventListener("keydown", handler, true);
    return function () { window.removeEventListener("keydown", handler, true); };
  }

  var running = false;
  var returnFocus = null;

  /* ---------- Welcome box (home page, first visit) ---------- */

  function showWelcome() {
    if (running || seen() || anyDialogOpen()) return;
    running = true;
    var box = el("div", { "class": "dialog-root tour-welcome" });
    var backdrop = el("div", { "class": "dialog-backdrop" });
    var panel = el("div", { "class": "dialog", role: "dialog", "aria-modal": "true", "aria-labelledby": "tour-welcome-title", "aria-describedby": "tour-welcome-text", tabindex: "-1" });
    var head = el("div", { "class": "dialog-head" });
    head.appendChild(el("h2", { id: "tour-welcome-title" }, "Welcome to BCC Song Grades"));
    var closeX = el("button", { type: "button", "class": "dialog-close", "aria-label": "Skip the tour" }, "×");
    head.appendChild(closeX);
    panel.appendChild(head);
    panel.appendChild(el("p", { "class": "lede", id: "tour-welcome-text" },
      "This site grades the lyrics of the songs BCC sings, testing each one against Scripture. Would you like a quick look around? It takes about a minute."));
    var actions = el("div", { "class": "tour-actions" });
    var go = el("button", { type: "button", "class": "tour-next" }, "Show me around");
    var skip = el("button", { type: "button", "class": "linkbtn" }, "Skip");
    actions.appendChild(go);
    actions.appendChild(skip);
    panel.appendChild(actions);
    box.appendChild(backdrop);
    box.appendChild(panel);
    document.body.appendChild(box);
    document.body.classList.add("dialog-open");

    var release = holdKeys(panel, skipIt);
    function closeBox() {
      release();
      box.remove();
      if (!anyDialogOpen()) document.body.classList.remove("dialog-open");
      running = false;
    }
    function skipIt() {
      remember("skipped");
      closeBox();
      var q = document.getElementById("q");
      if (q) q.focus({ preventScroll: true });
    }
    go.addEventListener("click", function () { closeBox(); startTour(); });
    skip.addEventListener("click", skipIt);
    closeX.addEventListener("click", skipIt);
    backdrop.addEventListener("click", skipIt);
    go.focus();
  }

  /* ---------- The tour itself (home page only) ---------- */

  function startTour() {
    if (running) return;
    var stops = STOPS.filter(function (s) { return document.querySelector(s.find); });
    if (!stops.length) return;
    running = true;
    returnFocus = document.activeElement;

    var layer = el("div", { "class": "tour-layer" });
    var hole = el("div", { "class": "tour-hole", "aria-hidden": "true" });
    var pop = el("div", { "class": "tour-pop", role: "dialog", "aria-modal": "true", "aria-labelledby": "tour-title", "aria-describedby": "tour-text", tabindex: "-1" });
    var count = el("p", { "class": "tour-count" });
    var title = el("h2", { id: "tour-title" });
    var text = el("p", { id: "tour-text", "aria-live": "polite" });
    var actions = el("div", { "class": "tour-actions" });
    var next = el("button", { type: "button", "class": "tour-next" });
    var back = el("button", { type: "button", "class": "linkbtn" }, "Back");
    var skip = el("button", { type: "button", "class": "linkbtn tour-skip" }, "Skip tour");
    actions.appendChild(next);
    actions.appendChild(back);
    actions.appendChild(skip);
    pop.appendChild(count);
    pop.appendChild(title);
    pop.appendChild(text);
    pop.appendChild(actions);
    layer.appendChild(hole);
    layer.appendChild(pop);
    document.body.appendChild(layer);
    document.body.classList.add("touring");

    var index = 0;
    var target = null;
    var frame = 0;

    function scrollFor(stop) {
      if (stop.top) { window.scrollTo(0, 0); return; }
      var r = target.getBoundingClientRect();
      var cover = 16;
      if (stop.below) {
        var c = document.querySelector(stop.below);
        if (c) cover = c.getBoundingClientRect().height + 24;
      }
      var room = window.innerHeight - pop.offsetHeight - 24;
      if (r.top < cover - 1 || r.bottom > room) window.scrollBy(0, r.top - cover);
    }

    function place() {
      frame = 0;
      if (!target) return;
      var r = target.getBoundingClientRect();
      var pad = 6;
      hole.style.top = (r.top - pad) + "px";
      hole.style.left = (r.left - pad) + "px";
      hole.style.width = (r.width + pad * 2) + "px";
      hole.style.height = (r.height + pad * 2) + "px";

      // Phones: the box sits at the bottom of the screen (set in style.css).
      if (window.matchMedia("(max-width: 600px)").matches) {
        pop.style.top = pop.style.left = "";
        pop.classList.add("tour-sheet");
        return;
      }
      pop.classList.remove("tour-sheet");
      var w = pop.offsetWidth, h = pop.offsetHeight, gap = 14, edge = 12;
      var top = r.bottom + pad + gap;
      if (top + h > window.innerHeight - edge) top = r.top - pad - gap - h;
      if (top < edge) top = Math.max(edge, window.innerHeight - h - edge);
      var left = Math.min(Math.max(edge, r.left), window.innerWidth - w - edge);
      pop.style.top = top + "px";
      pop.style.left = left + "px";
    }

    function queue() { if (!frame) frame = requestAnimationFrame(place); }

    function show(i) {
      index = i;
      var stop = stops[i];
      target = document.querySelector(stop.find);
      if (!target) { if (i < stops.length - 1) show(i + 1); else finish("done"); return; }
      count.textContent = (i + 1) + " of " + stops.length;
      title.textContent = stop.title;
      text.textContent = stop.text;
      back.hidden = i === 0;
      var last = i === stops.length - 1;
      next.textContent = last ? "Done" : "Next";
      skip.hidden = last;
      place();
      scrollFor(stop);
      place();
      next.focus({ preventScroll: true });
    }

    var release = holdKeys(pop, function () { finish("skipped"); }, function (dir) {
      if (dir > 0) next.click();
      else if (index > 0) show(index - 1);
    });

    function finish(status) {
      remember(status);
      release();
      window.removeEventListener("scroll", queue, true);
      window.removeEventListener("resize", queue);
      if (frame) cancelAnimationFrame(frame);
      layer.remove();
      document.body.classList.remove("touring");
      running = false;
      var focusTo = returnFocus && document.contains(returnFocus) && returnFocus !== document.body ? returnFocus : document.getElementById("q");
      if (focusTo) focusTo.focus({ preventScroll: true });
    }

    next.addEventListener("click", function () {
      if (index < stops.length - 1) show(index + 1);
      else finish("done");
    });
    back.addEventListener("click", function () { if (index > 0) show(index - 1); });
    skip.addEventListener("click", function () { finish("skipped"); });
    window.addEventListener("scroll", queue, true);
    window.addEventListener("resize", queue);
    show(0);
  }

  // Wait (briefly) for the page to fill in its search and filter menus first.
  // app.js marks the list drawn (data-drawn) even when the home page shows no
  // songs yet; a list that holds anything, such as a load-error line, counts too.
  // Only the newest wait goes ahead: a later call (such as the footer link)
  // cancels an earlier one, so the tour or welcome never opens twice.
  var waitTicket = 0;
  function whenCatalogReady(fn) {
    var ticket = ++waitTicket;
    var tries = 0;
    (function check() {
      if (ticket !== waitTicket) return;
      var list = document.getElementById("results");
      if ((list && (list.firstElementChild || list.hasAttribute("data-drawn"))) || tries++ > 40) fn();
      else setTimeout(check, 100);
    })();
  }

  /* ---------- "New here?" line (any other page, first visit) ---------- */

  function showNudge() {
    if (document.querySelector(".tour-nudge")) return;
    var bar = el("div", { "class": "tour-nudge", role: "region", "aria-label": "Site tour" });
    bar.appendChild(el("p", null, "New here? Take a one-minute tour of the site."));
    var actions = el("div", { "class": "tour-actions" });
    var go = el("a", { "class": "tour-next", href: catalogTourLink() }, "Take the tour");
    var no = el("button", { type: "button", "class": "linkbtn" }, "No thanks");
    actions.appendChild(go);
    actions.appendChild(no);
    bar.appendChild(actions);
    document.body.appendChild(bar);
    document.body.classList.add("nudging");
    no.addEventListener("click", function () {
      remember("skipped");
      bar.remove();
      document.body.classList.remove("nudging");
    });
  }

  /* ---------- "Take the tour" link in every footer ---------- */

  function addReplayLink() {
    var footer = document.querySelector("body > footer");
    if (!footer || footer.querySelector(".tour-replay")) return;
    var line = el("p", { "class": "tour-line" });
    var link = el("a", { "class": "tour-replay", href: catalogTourLink() }, "Take the tour");
    link.addEventListener("click", function (e) {
      if (!onCatalog()) return; // Other pages go to the home page, which starts it.
      e.preventDefault();
      whenCatalogReady(function () { if (!running) startTour(); });
    });
    line.appendChild(link);
    footer.appendChild(line);
  }

  function begin() {
    if (!unlocked()) return false;
    if (onCatalog()) {
      if (askedToStart()) {
        clearStartParam();
        var nudge = document.querySelector(".tour-nudge");
        if (nudge) nudge.remove();
        whenCatalogReady(startTour);
      } else if (!seen()) {
        whenCatalogReady(showWelcome);
      }
    } else if (!seen()) {
      showNudge();
    }
    return true;
  }

  function setup() {
    addReplayLink();
    if (begin()) return;
    // Still on the password screen: start once it is passed (gate.js adds "unlocked").
    if (!window.MutationObserver) return;
    var watch = new MutationObserver(function () {
      if (unlocked()) { watch.disconnect(); begin(); }
    });
    watch.observe(root, { attributes: true, attributeFilter: ["class"] });
  }

  // gate.js is loaded first, so its own check has already run when this does.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
})();
