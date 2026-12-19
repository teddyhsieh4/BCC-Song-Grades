function $(sel, root = document) { return root.querySelector(sel); }
function $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

async function loadSongs() {
  const res = await fetch("songs.json");
  if (!res.ok) throw new Error("Could not load the song list.");
  return res.json();
}

/* data/setlists.json, loaded once per page. Null if the file does not load.
   Days after asOf have not happened yet and are left out. */
let setlistsPromise = null;
function loadSetlists() {
  if (!setlistsPromise) {
    setlistsPromise = fetch("data/setlists.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.services)) return null;
        const asOf = data.asOf || "9999-12-31";
        return data.services.filter((day) => day && day.date && day.date <= asOf);
      })
      .catch(() => null);
  }
  return setlistsPromise;
}

/* Last service day each song id was sung. Null if the file does not load. */
async function loadLastSung() {
  const days = await loadSetlists();
  if (!days) return null;
  const last = {};
  days.forEach((day) => {
    (day.songs || []).forEach((id) => {
      if (!last[id] || day.date > last[id]) last[id] = day.date;
    });
  });
  return last;
}

/* Song page line: how often, how recently, and (when more than half its days share one)
   the occasion it is mostly sung at. One use per song per day. */
const OCCASION_PHRASE = {
  christmas: "at Christmas",
  "good-friday": "on Good Friday",
  easter: "at Easter",
  pp: "at Praise & Prayer",
  retreat: "at retreats",
  "new-year": "on New Year’s Eve"
};

/* Songs the setlists leave out on purpose. Their line says why instead of "no setlist days". */
const SETLIST_NOT_COUNTED = {
  "because-he-lives": "Sung to close every Sunday service, so the setlists do not count it."
};

function timesWord(n) {
  if (n === 1) return "once";
  if (n === 2) return "twice";
  return n + " times";
}

async function setlistLine(song) {
  const days = await loadSetlists();
  if (!days) return "";
  if (SETLIST_NOT_COUNTED[song.id]) return SETLIST_NOT_COUNTED[song.id];
  let count = 0;
  let last = "";
  const occ = {};
  days.forEach((day) => {
    if ((day.songs || []).indexOf(song.id) === -1) return;
    count += 1;
    if (day.date > last) last = day.date;
    if (day.occasion) occ[day.occasion] = (occ[day.occasion] || 0) + 1;
  });
  if (!count) return "Not on any setlist since 2018.";
  const parts = ["Sung " + timesWord(count) + " since 2018", "last sung " + shortDate(last)];
  const top = Object.keys(occ).sort((a, b) => occ[b] - occ[a])[0];
  if (top && count >= 2 && occ[top] * 2 > count && OCCASION_PHRASE[top]) {
    parts.push("mostly " + OCCASION_PHRASE[top]);
  }
  return parts.join(" · ") + ".";
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || "");
  return Number(m[3]) + " " + SHORT_MONTHS[Number(m[2]) - 1] + " " + m[1];
}

/* Working-memo sentences from the catalog Sheet ("Writer confirmed by you.") stay off the site. */
const MEMO_SENTENCE = /\b(?:confirmed by you|implied by your|(?:to )?match(?:es)? your|previous (?:row|ccli)|corrected to)\b/i;

function songNote(s) {
  const raw = String(s.notes || "").trim();
  if (!raw) return "";
  if (/logged under both titles/i.test(raw)) return "";
  if (/treat as one song/i.test(raw)) return "";
  const parts = raw.match(/[^.!?]+(?:[.!?]+[\u201d"\u2019)]*|$)\s*/g) || [raw];
  const note = parts.filter((p) => !MEMO_SENTENCE.test(p)).join("").trim();
  if (!note) return "";
  return `<div class="note">${esc(note)}</div>`;
}

function esc(s) { return BCC_GRADES.esc(s); }

function inlineMd(text) {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^\*\n]+)\*/g, "$1<em>$2</em>");
  return s;
}

function renderMarkdown(src) {
  const lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") { i += 1; continue; }
    if (/^---+$/.test(line.trim())) { out.push("<hr>"); i += 1; continue; }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const n = h[1].length;
      out.push("<h" + n + ">" + inlineMd(h[2]) + "</h" + n + ">");
      i += 1;
      continue;
    }
    if (/^\|/.test(line) && i + 1 < lines.length && /^\|\s*-/.test(lines[i + 1])) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) {
        rows.push(lines[i]);
        i += 1;
      }
      const cells = (row) => row.split("|").slice(1, -1).map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      let html = "<table><thead><tr>" + head.map((c) => "<th>" + inlineMd(c) + "</th>").join("") + "</tr></thead><tbody>";
      body.forEach((r) => {
        html += "<tr>" + r.map((c) => "<td>" + inlineMd(c) + "</td>").join("") + "</tr>";
      });
      html += "</tbody></table>";
      out.push(html);
      continue;
    }
    if (/^\*\*[^*]+\*\*:/.test(line)) {
      const items = [];
      while (i < lines.length && /^\*\*[^*]+\*\*:/.test(lines[i])) {
        items.push("<p>" + inlineMd(lines[i]) + "</p>");
        i += 1;
      }
      out.push(items.join("\n"));
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push("<li>" + inlineMd(lines[i].replace(/^[-*]\s+/, "")) + "</li>");
        i += 1;
      }
      out.push("<ul>" + items.join("") + "</ul>");
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push("<li>" + inlineMd(lines[i].replace(/^\d+\.\s+/, "")) + "</li>");
        i += 1;
      }
      out.push("<ol>" + items.join("") + "</ol>");
      continue;
    }
    const para = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() !== "" && !/^#{1,4}\s/.test(lines[i]) && !/^---+$/.test(lines[i].trim()) && !/^\|/.test(lines[i]) && !/^[-*]\s+/.test(lines[i]) && !/^\d+\.\s+/.test(lines[i])) {
      para.push(lines[i]);
      i += 1;
    }
    out.push("<p>" + inlineMd(para.join(" ")) + "</p>");
  }
  return out.join("\n");
}

async function loadReport(song) {
  const path = song.report || ("reports/" + song.id + ".md");
  const res = await fetch(path);
  if (!res.ok) return null;
  return res.text();
}

function statusLabel(song) { return BCC_GRADES.displayLabel(song); }
function badgeClass(song) { return BCC_GRADES.badgeClass(song); }
function actionLine(song) { return BCC_GRADES.actionLine(song); }

function haystack(song) {
  return [
    song.title, song.writers, song.ccli, song.family, song.year,
    song.variants, song.notes, song.yearsSeen, song.era
  ].join(" ").toLowerCase();
}

function rowScores(song) {
  if (!song.scores || typeof BCC_GRADES === "undefined" || !BCC_GRADES.DIMENSIONS) return "";
  const parts = BCC_GRADES.DIMENSIONS.filter((d) => Number.isInteger(song.scores[d.key])).map((d) =>
    `<span title="${esc(d.label)}"><i class="full">${esc(d.short || d.label)}</i><i class="tiny">${esc(d.tiny || d.short || d.label)}</i> <b>${song.scores[d.key]}</b></span>`);
  return parts.length ? `<p class="row-scores" aria-label="Scores out of 5">${parts.join("")}</p>` : "";
}

function optionLabel(el) {
  if (!el || el.selectedIndex < 0) return "";
  const opt = el.options[el.selectedIndex];
  return opt ? opt.text : el.value;
}

function activeFilterParts() {
  const parts = [];
  const q = ($("#q")?.value || "").trim();
  if (q) parts.push("\u201c" + q + "\u201d");
  const family = $("#family")?.value || "";
  if (family) parts.push(family);
  const era = $("#era")?.value || "";
  if (era) parts.push(era);
  const status = $("#status");
  if (status && status.value) parts.push(optionLabel(status));
  const sort = $("#sort");
  if (sort && sort.value && sort.value !== "az") parts.push(optionLabel(sort));
  return parts;
}

function renderCount(songs) {
  const count = $("#count");
  const reset = $("#reset-filters");
  const n = songs.length;
  const parts = activeFilterParts();
  if (count) {
    const noun = n === 1 ? "song" : "songs";
    count.textContent = parts.length ? n + " " + noun + " \u00b7 " + parts.join(" \u00b7 ") : n + " " + noun;
  }
  if (reset) reset.hidden = parts.length === 0;
}

function renderList(songs, lastSung) {
  const host = $("#results");
  if (!host) return;
  if (!songs.length) {
    host.innerHTML = '<p class="empty">No songs match that search.</p>';
    return;
  }
  /* lastSung is passed only while the list is sorted by last sung. The date leads the line,
     since the line is cut short on phones. */
  const when = (s) => {
    if (!lastSung) return "";
    return (lastSung[s.id] ? "Last sung " + esc(shortDate(lastSung[s.id])) : "No setlist date") + " · ";
  };
  host.innerHTML = songs.map((s) => `
    <a class="row" href="song.html?id=${encodeURIComponent(s.id)}">
      <h2>${esc(s.title)}</h2>
      <span class="badge ${badgeClass(s)}">${esc(statusLabel(s))}</span>
      <p class="meta">${when(s)}${esc(s.writers)}${s.year ? " · " + esc(s.year) : ""}${s.ccli ? " · CCLI " + esc(s.ccli) : ""} · ${s.timesLogged} logged</p>
      ${rowScores(s)}
    </a>
  `).join("");
}

/* Home page with nothing searched: no list, no count line, just the short facts line. */
function showHomeIdle(idle) {
  const host = $("#results");
  const facts = $("#home-facts");
  const countLine = $(".count-line");
  if (facts) facts.hidden = !idle;
  if (countLine) countLine.hidden = idle;
  if (host && idle) host.innerHTML = "";
}

function applyFilters(all) {
  const q = ($("#q")?.value || "").trim().toLowerCase();
  const family = $("#family")?.value || "";
  const era = $("#era")?.value || "";
  const status = $("#status")?.value || "";
  return all.filter((s) => {
    if (family && s.family !== family) return false;
    if (era && s.era !== era) return false;
    if (status === "graded" && s.status !== "graded") return false;
    if (status === "not-graded" && s.status !== "not-graded") return false;
    if (status && status !== "graded" && status !== "not-graded" && s.recommendation !== status) return false;
    if (q && !haystack(s).includes(q)) return false;
    return true;
  });
}

function gradeRank(song) {
  const labels = (typeof BCC_GRADES !== "undefined" && BCC_GRADES.OVERALL_LABELS) || [];
  const i = labels.indexOf(song.recommendation);
  return i === -1 ? -1 : i;
}

function sortSongs(songs, how, lastSung) {
  const byTitle = (a, b) => a.title.localeCompare(b.title);
  const byLogged = (a, b) => (b.timesLogged || 0) - (a.timesLogged || 0) || byTitle(a, b);
  const list = songs.slice();
  if (how === "logged") return list.sort(byLogged);
  if (how === "lastsung" && lastSung) {
    /* Longest ago first. Same day: most sung first. Songs with no setlist date go last. */
    return list.sort((a, b) => {
      const da = lastSung[a.id] || "";
      const db = lastSung[b.id] || "";
      if (!da && !db) return byTitle(a, b);
      if (!da) return 1;
      if (!db) return -1;
      return da.localeCompare(db) || byLogged(a, b);
    });
  }
  if (how === "grade") {
    /* Avoid first, then Weak, up to Excellent / Prefer. Ungraded songs go last. */
    return list.sort((a, b) => {
      const ra = gradeRank(a);
      const rb = gradeRank(b);
      if (ra === -1 && rb === -1) return byTitle(a, b);
      if (ra === -1) return 1;
      if (rb === -1) return -1;
      return rb - ra || byTitle(a, b);
    });
  }
  if (how === "recent") {
    return list.sort((a, b) => {
      const da = a.status === "graded" ? a.gradeDate || "" : "";
      const db = b.status === "graded" ? b.gradeDate || "" : "";
      if (!da && !db) return byTitle(a, b);
      if (!da) return 1;
      if (!db) return -1;
      return db.localeCompare(da) || byTitle(a, b);
    });
  }
  return list.sort(byTitle);
}

function fillSelect(sel, values, blank) {
  if (!sel) return;
  sel.innerHTML = `<option value="">${blank}</option>` +
    values.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
}

const CATALOG_STATE_KEY = "bcc-catalog-state";

/* Two pages share the search and filters: the home page (index.html), which shows
   songs only after a search or filter, and Songs (songs.html), which always lists every song. */
function onHomePage() { return !!document.querySelector("main.home"); }
function listPage() { return onHomePage() ? "index.html" : "songs.html"; }

/* Keep search and filters in the address bar, and remember the list order for Previous / Next on song pages. */
function rememberCatalog(fields, list) {
  const qs = new URLSearchParams();
  fields.forEach((id) => {
    const el = document.getElementById(id);
    const v = el ? el.value.trim() : "";
    if (v && !(id === "sort" && v === "az")) qs.set(id, v);
  });
  const search = qs.toString() ? "?" + qs.toString() : "";
  const page = listPage();
  try { history.replaceState(null, "", page + search); } catch (err) { /* ignore */ }
  try {
    sessionStorage.setItem(CATALOG_STATE_KEY, JSON.stringify({ page, search, ids: list.map((s) => s.id) }));
  } catch (err) { /* storage can be unavailable */ }
}

/* Quiet home page: no list to go back to, so song pages fall back to Songs. */
function forgetCatalog() {
  try { history.replaceState(null, "", "index.html"); } catch (err) { /* ignore */ }
  try { sessionStorage.removeItem(CATALOG_STATE_KEY); } catch (err) { /* ignore */ }
}

function readCatalogState() {
  try {
    const raw = sessionStorage.getItem(CATALOG_STATE_KEY);
    const state = raw ? JSON.parse(raw) : null;
    if (state && Array.isArray(state.ids)) return state;
  } catch (err) { /* ignore */ }
  return null;
}

async function initHome() {
  const [all, lastSung] = await Promise.all([loadSongs(), loadLastSung()]);
  /* Without the setlist file there is nothing to sort by, so drop that choice. */
  if (!lastSung) {
    const opt = $('#sort option[value="lastsung"]');
    if (opt) opt.remove();
  }
  all.sort((a, b) => a.title.localeCompare(b.title));
  const families = [...new Set(all.map((s) => s.family))].sort();
  const eras = [...new Set(all.map((s) => s.era))];
  fillSelect($("#family"), families, "All families");
  const eraOrder = BCC_GRADES.ERAS;
  fillSelect($("#era"), eraOrder.filter((e) => eras.includes(e)), "All eras");

  const FIELDS = ["q", "family", "era", "status", "sort"];
  const params = new URLSearchParams(location.search);
  FIELDS.forEach((id) => {
    const el = document.getElementById(id);
    const v = params.get(id);
    if (!el || v === null) return;
    if (el.tagName === "SELECT" && ![...el.options].some((o) => o.value === v)) return;
    el.value = v;
  });

  const home = onHomePage();
  const draw = () => {
    const how = $("#sort")?.value || "az";
    /* The home page stays quiet until someone searches, filters, or sorts. */
    if (home && !activeFilterParts().length) {
      showHomeIdle(true);
      forgetCatalog();
      return;
    }
    if (home) showHomeIdle(false);
    const list = sortSongs(applyFilters(all), how, lastSung);
    renderList(list, how === "lastsung" ? lastSung : null);
    renderCount(list);
    rememberCatalog(FIELDS, list);
  };
  const resetBtn = $("#reset-filters");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      FIELDS.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.value = id === "sort" ? "az" : "";
      });
      /* replaceState inside rememberCatalog, so Back still leaves the catalog. */
      draw();
    });
  }
  FIELDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", draw);
    if (el) el.addEventListener("change", draw);
  });
  const gradedCount = all.filter((s) => s.status === "graded").length;
  const logCount = all.reduce((n, s) => n + (s.timesLogged || 0), 0);
  const facts = $("#home-facts-text");
  if (facts) {
    facts.textContent = all.length + " songs, " +
      (gradedCount === all.length ? "all graded" : gradedCount + " graded") +
      ", from " + logCount.toLocaleString("en-US") + " setlist logs since 2018.";
  }
  $("#stat-songs") && ($("#stat-songs").textContent = String(all.length));
  $("#stat-graded") && ($("#stat-graded").textContent = String(all.filter((s) => s.status === "graded").length));
  $("#stat-logs") && ($("#stat-logs").textContent = String(all.reduce((n, s) => n + (s.timesLogged || 0), 0)));
  draw();
  const results = $("#results");
  if (results) results.setAttribute("data-drawn", "1");
}

const PINNED_SECTIONS = ["Thesis", "Overall recommendation", "Alternative song suggestions", "Setlist notes"];

function trimEdges(lines) {
  const blank = (l) => /^(-{3,})?$/.test(l.trim());
  while (lines.length && blank(lines[0])) lines.shift();
  while (lines.length && blank(lines[lines.length - 1])) lines.pop();
  return lines;
}

function splitReport(md) {
  const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
  const intro = [];
  const sections = [];
  let current = null;
  lines.forEach((line) => {
    const m = line.match(/^##\s+(.*)$/);
    if (m) {
      current = { title: m[1].trim(), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else if (!/^#\s/.test(line)) {
      intro.push(line);
    }
  });
  sections.forEach((sec) => { sec.body = trimEdges(sec.lines).join("\n"); });
  return { intro: trimEdges(intro).join("\n"), sections };
}

function isPinned(title) {
  return PINNED_SECTIONS.some((p) => title.toLowerCase().startsWith(p.toLowerCase()));
}

function scoreBars(song) {
  if (!song.scores || typeof BCC_GRADES === "undefined" || !BCC_GRADES.DIMENSIONS) return "";
  const max = BCC_GRADES.SCORE_MAX || 5;
  const rows = BCC_GRADES.DIMENSIONS.filter((d) => Number.isInteger(song.scores[d.key])).map((d) => {
    const v = song.scores[d.key];
    return `<div class="scoreline">
      <span class="label">${esc(d.label)}</span>
      <span class="meter"><i style="width:${(v / max) * 100}%"></i></span>
      <span class="c">${v} / ${max}</span>
    </div>`;
  });
  return rows.length ? `<div class="scorebars" aria-label="Scores">${rows.join("")}</div>` : "";
}

function detailsBlock(title, html) {
  return `<details class="rsec"><summary>${inlineMd(title)}</summary><div class="rbody">${html}</div></details>`;
}

function renderReport(md) {
  const { intro, sections } = splitReport(md);
  const pinned = PINNED_SECTIONS
    .map((p) => sections.find((sec) => sec.title.toLowerCase().startsWith(p.toLowerCase())))
    .filter(Boolean);
  const rest = sections.filter((sec) => !isPinned(sec.title));
  const top = pinned.map((sec) => `<section class="rtop"><h2>${inlineMd(sec.title)}</h2>${renderMarkdown(sec.body)}</section>`).join("");
  const more = rest.length ? `
    <div class="more-head">
      <h2>Full report</h2>
      <button type="button" class="linkbtn" id="toggle-all">Open all</button>
    </div>
    ${rest.map((sec) => detailsBlock(sec.title, renderMarkdown(sec.body))).join("")}` : "";
  return { html: top + more, intro };
}

/* Song details: who CCLI credits when churches report this song (copyrightAdmin in songs.json,
   from the SongSelect copyright line). Hidden until the field is filled. See ccli.html. */
function royaltyRow(s) {
  const raw = s.copyrightAdmin;
  const list = (Array.isArray(raw) ? raw : raw == null ? [] : [raw]).map((x) => String(x).trim()).filter(Boolean);
  if (!list.length) return "";
  const body = list.length === 1 && list[0] === "Public domain"
    ? "Public domain. No CCLI royalties are paid on it."
    : `When churches report this song, CCLI credits its royalties to ${esc(list.join(" and "))}.`;
  return `<div class="idwide"><dt>CCLI royalties</dt><dd>${body} <a href="ccli.html">How CCLI works</a></dd></div>`;
}

function songDetails(s, reportIntro) {
  return detailsBlock("Song details", `
    <dl class="idgrid">
      <div><dt>Year written</dt><dd>${esc(s.year || "None on file")}</dd></div>
      <div><dt>CCLI</dt><dd>${s.ccli ? esc(s.ccli) : "None on file"}</dd></div>
      ${royaltyRow(s)}
      <div><dt>Times logged (2018–Dec 2026)</dt><dd>${s.timesLogged}</dd></div>
      <div><dt>Years seen</dt><dd>${esc(s.yearsSeen || "None on file")}</dd></div>
    </dl>
    ${s.variants ? `<p><strong>Setlist variants.</strong> ${esc(s.variants)}</p>` : ""}
    ${songNote(s)}
    ${reportIntro ? renderMarkdown(reportIntro) : ""}
  `);
}

function wireToggleAll(root) {
  const btn = $("#toggle-all", root);
  if (!btn) return;
  const all = () => $$("#report-body details.rsec", root);
  const sync = () => { btn.textContent = all().every((d) => d.open) ? "Close all" : "Open all"; };
  btn.addEventListener("click", () => {
    const open = !all().every((d) => d.open);
    all().forEach((d) => { d.open = open; });
    sync();
  });
  all().forEach((d) => d.addEventListener("toggle", sync));
}

/* The list page the reader came from: the home page search or Songs. Songs when unknown. */
function catalogPage() {
  const state = readCatalogState();
  return state && (state.page === "index.html" || state.page === "songs.html") ? state.page : "songs.html";
}

function catalogHref() {
  const state = readCatalogState();
  return catalogPage() + (state && state.search ? state.search : "");
}

function backLabel(short) {
  if (catalogPage() === "index.html") return short ? "← Search" : "Back to your search";
  return short ? "← All songs" : "Back to all songs";
}

function cameFromCatalog() {
  try {
    const ref = new URL(document.referrer);
    return ref.origin === location.origin && /\/((index|songs)\.html)?$/.test(ref.pathname);
  } catch (err) {
    return false;
  }
}

/* Back links return to the catalog with the same search and filters. Going back in history also keeps the scroll spot. */
function wireBackLinks(root) {
  $$("a[data-back]", root).forEach((a) => {
    a.setAttribute("href", catalogHref());
    a.textContent = backLabel(a.hasAttribute("data-short"));
    a.addEventListener("click", (e) => {
      if (cameFromCatalog() && history.length > 1) {
        e.preventDefault();
        history.back();
      }
    });
  });
}

/* Previous / Next follow the list the reader came from, or the full A to Z list. */
function prevNext(all, song) {
  const state = readCatalogState();
  const fromList = !!(state && state.ids.includes(song.id));
  const ids = fromList ? state.ids : all.slice().sort((a, b) => a.title.localeCompare(b.title)).map((s) => s.id);
  const i = ids.indexOf(song.id);
  if (i === -1 || ids.length < 2) return "";
  const byId = new Map(all.map((s) => [s.id, s]));
  const prev = i > 0 ? byId.get(ids[i - 1]) : null;
  const next = i < ids.length - 1 ? byId.get(ids[i + 1]) : null;
  const link = (s, dir) => s ? `<a class="pn-${dir}" href="song.html?id=${encodeURIComponent(s.id)}">
      <span class="pn-dir">${dir === "prev" ? "← Previous" : "Next →"}</span>
      <span class="pn-title">${esc(s.title)}</span></a>` : "<span></span>";
  return `<nav class="prevnext" aria-label="More songs">${link(prev, "prev")}${link(next, "next")}</nav>
    <p class="pn-count">${i + 1} of ${ids.length} in ${fromList ? "your list" : "all songs"}</p>`;
}

const LYRICS_NOTE = '<div class="note">This page does not reprint the full lyric. CCLI covers congregational use (service slides, SongSelect, printed charts), not a lyrics catalog on this site. Grade reports quote short lines for analysis only. Use SongSelect or a printed chart for the complete text.</div>';

function wirePrint() {
  let closed = [];
  window.addEventListener("beforeprint", () => {
    closed = $$("details.rsec:not([open])");
    closed.forEach((d) => { d.open = true; });
  });
  window.addEventListener("afterprint", () => {
    closed.forEach((d) => { d.open = false; });
    closed = [];
  });
}

async function initSong() {
  wirePrint();
  const id = new URLSearchParams(location.search).get("id");
  const host = $("#song");
  if (!host) return;
  const all = await loadSongs();
  const s = all.find((x) => x.id === id);
  if (!s) {
    host.innerHTML = '<p class="empty">That song is not in the list. <a href="songs.html">See all songs</a>.</p>';
    return;
  }
  document.title = s.title + " · BCC Song Grades";
  const head = `
    <p class="crumb"><a data-back data-short href="songs.html">← All songs</a></p>
    <p class="kicker">${esc(s.family || "Song")}</p>
    <h1>${esc(s.title)}</h1>
    <p class="lede">${esc(s.writers)}</p>
    <p class="grade-line"><span class="badge ${badgeClass(s)}">${esc(statusLabel(s))}</span><span class="grade-action">${esc(actionLine(s))}</span></p>
    <p class="sung-line" id="sung-line" hidden></p>
  `;

  let md = null;
  if (s.status === "graded") {
    try { md = await loadReport(s); } catch (err) { md = null; }
  }

  if (!md) {
    host.innerHTML = head + `
      <dl class="idgrid">
        <div><dt>Year written</dt><dd>${esc(s.year || "None on file")}</dd></div>
        <div><dt>CCLI</dt><dd>${s.ccli ? esc(s.ccli) : "None on file"}</dd></div>
        ${royaltyRow(s)}
        <div><dt>Times logged (2018–Dec 2026)</dt><dd>${s.timesLogged}</dd></div>
        <div><dt>Years seen</dt><dd>${esc(s.yearsSeen || "None on file")}</dd></div>
      </dl>
      <p class="no-grade">No published grade yet. The report will be posted here after approval.</p>
      ${s.variants ? detailsBlock("Also logged as", `<p>${esc(s.variants)}</p>`) : ""}
      ${songNote(s)}
      ${LYRICS_NOTE}
      ${prevNext(all, s)}
      <p class="back-link"><a data-back href="songs.html">Back to all songs</a></p>
    `;
    wireBackLinks(host);
    showSetlistLine(s);
    return;
  }

  const report = renderReport(md);
  host.innerHTML = head + `
    ${scoreBars(s)}
    <div id="report-body">${report.html}</div>
    ${songDetails(s, report.intro)}
    ${LYRICS_NOTE}
    ${prevNext(all, s)}
    <p class="back-link"><a data-back href="songs.html">Back to all songs</a></p>
  `;
  wireToggleAll(host);
  wireBackLinks(host);
  showSetlistLine(s);
}

/* Fills the line under the grade. It stays hidden if the setlist file does not load. */
async function showSetlistLine(song) {
  const text = await setlistLine(song);
  const el = $("#sung-line");
  if (!el || !text) return;
  el.textContent = text;
  el.hidden = false;
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#results")) initHome().catch((e) => {
    const host = $("#results");
    if (host) host.innerHTML = `<p class="empty">${esc(e.message)}</p>`;
  });
  if ($("#song")) initSong().catch((e) => {
    const host = $("#song");
    if (host) host.innerHTML = `<p class="empty">${esc(e.message)}</p>`;
  });
});
