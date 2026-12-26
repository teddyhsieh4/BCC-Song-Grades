function esc(s) { return BCC_GRADES.esc(s); }
function statusLabel(song) { return BCC_GRADES.displayLabel(song); }
function badgeClass(song) { return BCC_GRADES.badgeClass(song); }

/* Catalog links reuse the query keys index.html already understands.
   A zero count is not a link: there is nothing to open. */
function catalogQuery(params) {
  const qs = new URLSearchParams();
  Object.keys(params).forEach((key) => {
    if (params[key]) qs.set(key, params[key]);
  });
  const search = qs.toString();
  return "index.html" + (search ? "?" + search : "");
}

function barAria(name, count, unit, extra) {
  const n = count || 0;
  if (unit === "time") {
    const noun = n === 1 ? "time sung" : "times sung";
    let text = "View " + name + " songs";
    if (extra) text += ", " + extra;
    return text + ". " + n + " " + noun + ".";
  }
  const noun = n === 1 ? "song" : "songs";
  return "View " + n + " " + name + " " + noun + ".";
}

/* Each bar with a count is its own <a>. The browser cancels a tap that
   becomes a scroll, so do not navigate from touchstart or pointerdown.
   A zero count stays plain text. */
function bars(rows, hostId, opts) {
  const host = document.getElementById(hostId);
  if (!host) return;
  const options = opts || {};
  const colorFor = options.colorFor;
  const hrefFor = options.hrefFor;
  const unit = options.unit || "song";
  const extra = options.extra || "";
  const max = Math.max(...rows.map((r) => r.count || 0), 1);
  const total = rows.reduce((sum, r) => sum + (r.count || 0), 0);
  const pct = (n) => {
    if (!total || !n) return "0%";
    const p = (n / total) * 100;
    return p < 1 ? "<1%" : `${Math.round(p)}%`;
  };
  host.innerHTML = rows.map((r) => {
    const count = r.count || 0;
    const href = count > 0 && hrefFor ? hrefFor(r) : "";
    const tone = colorFor ? colorFor(r.name) : "";
    const open = href
      ? `<a class="barline" href="${esc(href)}" aria-label="${esc(barAria(r.name, count, unit, extra))}">`
      : `<div class="barline">`;
    const close = href ? "</a>" : "</div>";
    return `${open}
      <div class="label">${esc(r.name)}</div>
      <div class="meter"><i class="${tone ? esc(tone) : ""}" style="width:${(count / max) * 100}%"></i></div>
      <div class="c">${count} <span class="pct">${esc(pct(count))}</span></div>
    ${close}`;
  }).join("");
}

async function init() {
  const res = await fetch("insights.json");
  const d = await res.json();
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("n-songs", d.uniqueSongs);
  set("n-graded", d.graded);
  set("n-sum", d.timesLoggedSum);
  set("n-asof", d.asOf);
  set("n-notgraded", d.notGraded);
  /* With every song graded, the "Not yet graded" box would only show 0.
     Hide it, and let the other three boxes fill the row, until a song is ungraded again. */
  const allGraded = !d.notGraded;
  const notGradedBox = document.getElementById("stat-notgraded");
  if (notGradedBox) notGradedBox.hidden = allGraded;
  const statsRow = document.getElementById("ins-stats");
  if (statsRow) statsRow.classList.toggle("stats-3", allGraded);
  const labelClass = (name) => {
    const meta = typeof BCC_GRADES !== "undefined" && BCC_GRADES.LABEL_META ? BCC_GRADES.LABEL_META[name] : null;
    return meta ? meta.cls : "";
  };
  bars(d.recommendations || [], "grade-bars", {
    colorFor: labelClass,
    unit: "song",
    hrefFor: (r) => catalogQuery({ status: r.name })
  });
  /* The bar counts times sung. The catalog still lists songs, most sung first. */
  bars(d.recommendationsByLogs || [], "grade-log-bars", {
    colorFor: labelClass,
    unit: "time",
    extra: "most sung first",
    hrefFor: (r) => catalogQuery({ status: r.name, sort: "logged" })
  });
  set("n-logged-graded", d.loggedGraded);
  const allLogs = (d.loggedGraded || 0) + (d.loggedNotGraded || 0);
  set("n-logged-notgraded", d.loggedNotGraded);
  set("n-logged-all", allLogs);
  set("n-logged-notgraded-pct", allLogs ? `${Math.round((d.loggedNotGraded / allLogs) * 100)}%` : "0%");
  /* The note about ungraded songs only makes sense while some are ungraded. */
  const notGradedNote = document.getElementById("logged-notgraded-note");
  if (notGradedNote) notGradedNote.hidden = !d.loggedNotGraded;
}

/* One grade chart, two counts. Both are drawn on load; the switch shows one. */
function initGradeSwitch() {
  const buttons = document.querySelectorAll(".mix-switch button[data-gm]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-gm");
      buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      ["songs", "uses"].forEach((m) => {
        const box = document.getElementById("gm-" + m);
        if (box) box.hidden = m !== mode;
      });
    });
  });
}

/* Workhorses and hidden gems: one box per grade.
   "Often" and "rarely" are the top and bottom quarters of graded songs by times sung,
   so the lines move as more songs are graded. */
function lastYear(song) {
  const years = String(song.yearsSeen || "").match(/\d{4}/g);
  return years ? years[years.length - 1] : "";
}

function timesText(n) {
  return n + (n === 1 ? " time" : " times");
}

function quarterCuts(songs) {
  const t = songs.map((s) => s.timesLogged || 0).sort((a, b) => a - b);
  if (!t.length) return { low: 0, high: 0 };
  const at = (q) => t[Math.min(t.length - 1, Math.floor(q * t.length))];
  return { low: at(0.25), high: at(0.75) };
}

/* Which songs each box lists: the ones worth a second look for that grade. */
const BOX_WATCH = {
  "Excellent / Prefer": { side: "rare", title: "Sung rarely" },
  "Strong": { side: "rare", title: "Sung rarely" },
  "Acceptable with notes": { side: "often", title: "Sung often" },
  "Weak": { side: "often", title: "Sung often" },
  "Avoid": { side: "often", title: "Sung often" }
};

async function initGradeBoxes() {
  const host = document.getElementById("gradeboxes");
  if (!host) return;
  const res = await fetch("songs.json");
  const all = await res.json();
  const graded = all.filter((s) => s.status === "graded" && BCC_GRADES.isAllowedLabel(s.recommendation));
  if (!graded.length) return;
  const cuts = quarterCuts(graded);
  const band = (s) => {
    const n = s.timesLogged || 0;
    if (n >= cuts.high) return "often";
    if (n <= cuts.low) return "rare";
    return "some";
  };
  const note = document.getElementById("box-note");
  if (note) {
    note.textContent += ` Often means ${cuts.high} or more times since 2018. Rarely means ${cuts.low} or fewer. Each line marks a quarter of the graded songs.`;
  }

  host.innerHTML = BCC_GRADES.OVERALL_LABELS.map((label) => {
    const meta = BCC_GRADES.LABEL_META[label] || {};
    const cls = meta.cls || "";
    const songs = graded.filter((s) => s.recommendation === label);
    const count = { often: 0, some: 0, rare: 0 };
    songs.forEach((s) => { count[band(s)] += 1; });
    const total = songs.length || 1;
    const seg = (k) => count[k] ? `<i class="${k}" style="width:${(count[k] / total) * 100}%"></i>` : "";
    const watch = BOX_WATCH[label];
    const picks = songs
      .filter((s) => band(s) === watch.side)
      .sort((a, b) => watch.side === "often"
        ? (b.timesLogged - a.timesLogged) || a.title.localeCompare(b.title)
        : (a.timesLogged - b.timesLogged) || a.title.localeCompare(b.title));
    const list = picks.length
      ? `<details>
          <summary>${esc(watch.title)}: ${picks.length} ${picks.length === 1 ? "song" : "songs"}</summary>
          <ul class="boxsongs">${picks.map((s) => {
            const last = lastYear(s);
            return `<li><a href="song.html?id=${encodeURIComponent(s.id)}">
              <span class="t">${esc(s.title)}</span>
              <span class="m">${esc(timesText(s.timesLogged || 0))}${last ? "<br>last " + esc(last) : ""}</span>
            </a></li>`;
          }).join("")}</ul>
        </details>`
      : `<p class="none">${esc(watch.title)}: none.</p>`;
    return `<section class="gradebox ${esc(cls)}" aria-label="${esc(label)}">
      <div class="gradebox-head">
        <span class="badge ${esc(cls)}">${esc(label)}</span>
        <span class="gradebox-n">${songs.length}<small>${songs.length === 1 ? "song" : "songs"}</small></span>
      </div>
      <p class="gradebox-action">${esc(meta.action || "")}</p>
      <div class="usebar" aria-hidden="true">${seg("often")}${seg("some")}${seg("rare")}</div>
      <div class="usekey">
        <span class="often">Often <b>${count.often}</b></span>
        <span class="some">Sometimes <b>${count.some}</b></span>
        <span class="rare">Rarely <b>${count.rare}</b></span>
      </div>
      ${list}
    </section>`;
  }).join("");
}

/* Year by year: one 100% bar per calendar year. "Times sung" counts each
   song once per service day in data/setlists.json, the same rule as
   timesLogged. "Each song once" counts each song once in every year listed
   in its yearsSeen. If the setlist file does not load, only the second
   count is offered. */
const MIX_FAMILY_FOLD = {
  "Chorus medley": "Chorus",
  "Hymn / Christmas": "Hymn",
  "Shane & Shane / Worship Initiative": "Modern hymn"
};
const MIX_FAMILIES = ["Modern", "Hymn", "Sovereign Grace", "Chorus", "Modern hymn", "Vineyard", "CityAlight", "Getty"];
const MIX_NOT_GRADED = "Not graded yet";
let mixSongs = [];
let mixMode = "grade";
let mixCount = "uses";
let mixServices = null;
let mixAsOf = "";

function mixGroups(mode) {
  if (mode === "grade") {
    return BCC_GRADES.OVERALL_LABELS.map((name) => ({ name, cls: "g-" + BCC_GRADES.LABEL_META[name].cls }))
      .concat([{ name: MIX_NOT_GRADED, cls: "g-wait" }]);
  }
  if (mode === "family") {
    return MIX_FAMILIES.map((name, i) => ({ name, cls: "f" + (i + 1) }));
  }
  return BCC_GRADES.ERAS.map((name, i) => ({ name, cls: name === "Unknown / traditional" ? "g-wait" : "f" + (i + 1) }));
}

function mixKey(song, mode) {
  if (mode === "grade") {
    return song.status === "graded" && BCC_GRADES.isAllowedLabel(song.recommendation) ? song.recommendation : MIX_NOT_GRADED;
  }
  if (mode === "family") return MIX_FAMILY_FOLD[song.family] || song.family;
  return song.era || "Unknown / traditional";
}

function pctText(n, total) {
  if (!total || !n) return "0%";
  const p = (n / total) * 100;
  return p < 1 ? "<1%" : Math.round(p) + "%";
}

function drawMix() {
  const host = document.getElementById("mix-years");
  const legend = document.getElementById("mix-legend");
  if (!host || !mixSongs.length) return;
  const groups = mixGroups(mixMode);
  const years = {};
  const add = (y, key) => {
    years[y] = years[y] || {};
    years[y][key] = (years[y][key] || 0) + 1;
  };
  const byUse = mixCount === "uses" && mixServices;
  if (byUse) {
    const byId = {};
    mixSongs.forEach((song) => { byId[song.id] = song; });
    mixServices.forEach((day) => {
      const y = String(day.date || "").slice(0, 4);
      (day.songs || []).forEach((id) => {
        if (byId[id]) add(y, mixKey(byId[id], mixMode));
      });
    });
  } else {
    mixSongs.forEach((song) => {
      const key = mixKey(song, mixMode);
      (String(song.yearsSeen || "").match(/\d{4}/g) || []).forEach((y) => add(y, key));
    });
  }
  const unit = byUse ? "times" : "songs";
  const note = document.getElementById("mix-note");
  if (note) {
    note.textContent = byUse
      ? "A song counts once for each day we sang it, so the songs we sing most weigh most."
      : "Every song we sang that year counts once, however often we sang it.";
  }
  const list = Object.keys(years).sort();
  const latest = list[list.length - 1];
  /* Drop groups no year uses, so the legend only names what is drawn. */
  const used = groups.filter((g) => list.some((y) => years[y][g.name]));
  if (legend) {
    legend.innerHTML = used.map((g) => `<span><i class="mix-sw ${esc(g.cls)}"></i>${esc(g.name)}</span>`).join("");
  }
  host.innerHTML = list.map((y) => {
    const counts = years[y];
    const total = used.reduce((sum, g) => sum + (counts[g.name] || 0), 0);
    const label = y === latest ? y + " so far" : y;
    const segs = used.map((g) => {
      const n = counts[g.name] || 0;
      if (!n) return "";
      const w = (n / total) * 100;
      const text = w >= 9 ? `<b>${esc(pctText(n, total))}</b>` : "";
      return `<i class="mix-seg ${esc(g.cls)}" style="flex-grow:${n}" title="${esc(g.name + ": " + pctText(n, total))}">${text}</i>`;
    }).join("");
    const rows = used.map((g) => {
      const n = counts[g.name] || 0;
      return `<tr><th scope="row"><i class="mix-sw ${esc(g.cls)}"></i>${esc(g.name)}</th><td>${esc(pctText(n, total))}</td><td>${n}</td></tr>`;
    }).join("");
    return `<details class="mixrow">
      <summary>
        <span class="mix-year">${esc(label)}<small>${total} ${esc(unit)}</small></span>
        <span class="mix-bar" aria-hidden="true">${segs}</span>
      </summary>
      <table class="mix-table">
        <thead><tr><th scope="col">${esc(label)}</th><th scope="col">Share</th><th scope="col">${byUse ? "Times" : "Songs"}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </details>`;
  }).join("");
  const foot = document.getElementById("mix-foot");
  if (foot) {
    foot.textContent = mixMode === "family"
      ? "Small families are folded in: Chorus medley into Chorus, Hymn / Christmas into Hymn, and Shane & Shane / Worship Initiative into Modern hymn."
      : mixMode === "era"
        ? "Era follows when the words were written, not when the arrangement was made. Eras run oldest to newest from left to right."
        : "Songs without a published report show in gray, so the colored share will grow as grading continues.";
  }
}

async function initMix() {
  const host = document.getElementById("mix-years");
  if (!host) return;
  const res = await fetch("songs.json");
  mixSongs = await res.json();
  try {
    const sres = await fetch("data/setlists.json");
    if (sres.ok) {
      const sdata = await sres.json();
      mixServices = sdata.services || null;
      mixAsOf = sdata.asOf || "";
    }
  } catch (e) {
    mixServices = null;
  }
  if (!mixServices) {
    mixCount = "songs";
    const countSwitch = document.getElementById("mix-count");
    if (countSwitch) countSwitch.hidden = true;
  }
  function wire(attr, set) {
    const buttons = document.querySelectorAll(".mix-switch button[" + attr + "]");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        set(btn.getAttribute(attr));
        buttons.forEach((b) => {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        drawMix();
      });
    });
  }
  wire("data-mix", (v) => { mixMode = v; });
  wire("data-count", (v) => { mixCount = v; });
  drawMix();
  initComing();
  initRotation();
  initCats();
  initSetGrades();
  initSongAge();
  initGrids();
  initWriters();
  initHighlights();
}

/* Rubric categories: the average of each of the five scores across graded
   songs, weighted by times sung (once per service day in
   data/setlists.json). Filters: year and song family, with the same family
   folds as Year by year. Without the setlist file, the weights fall back to
   timesLogged and the year filter is hidden. */
function catYears() {
  if (!mixServices) return [];
  const set = {};
  mixServices.forEach((day) => { set[String(day.date || "").slice(0, 4)] = true; });
  return Object.keys(set).filter((y) => /^\d{4}$/.test(y)).sort();
}

function catTally(year, family) {
  const byId = {};
  mixSongs.forEach((song) => { byId[song.id] = song; });
  const uses = {};
  let total = 0;
  const count = (song, n) => {
    if (family && mixKey(song, "family") !== family) return;
    total += n;
    uses[song.id] = (uses[song.id] || 0) + n;
  };
  if (mixServices) {
    mixServices.forEach((day) => {
      if (year && String(day.date || "").slice(0, 4) !== year) return;
      (day.songs || []).forEach((id) => { if (byId[id]) count(byId[id], 1); });
    });
  } else {
    mixSongs.forEach((song) => count(song, Number(song.timesLogged) || 0));
  }
  const sums = {};
  BCC_GRADES.DIMENSIONS.forEach((d) => { sums[d.key] = 0; });
  let graded = 0;
  let songs = 0;
  Object.keys(uses).forEach((id) => {
    const song = byId[id];
    const scores = song.scores || {};
    const ok = song.status === "graded" && BCC_GRADES.DIMENSIONS.every((d) => BCC_GRADES.isScore(scores[d.key]));
    if (!ok) return;
    graded += uses[id];
    songs += 1;
    BCC_GRADES.DIMENSIONS.forEach((d) => { sums[d.key] += scores[d.key] * uses[id]; });
  });
  const avgs = BCC_GRADES.DIMENSIONS.map((d) => ({
    name: d.short,
    full: d.label,
    avg: graded ? sums[d.key] / graded : 0
  }));
  return { avgs, graded, songs, total };
}

function drawCats() {
  const host = document.getElementById("cat-bars");
  if (!host) return;
  const yearSel = document.getElementById("cat-year");
  const famSel = document.getElementById("cat-family");
  const year = yearSel ? yearSel.value : "";
  const family = famSel ? famSel.value : "";
  const years = catYears();
  const latest = years[years.length - 1];
  const when = year ? (year === latest ? "in " + year + " so far" : "in " + year) : "across all years";
  const t = catTally(year, family);
  const lowest = document.getElementById("cat-lowest");
  const foot = document.getElementById("cat-foot");
  /* Empty-chart messages stay in view; the counting line sits under "How this is counted". */
  const empty = document.getElementById("cat-empty");
  if (empty) empty.textContent = "";
  if (!t.graded) {
    host.innerHTML = "";
    if (lowest) lowest.textContent = "";
    if (foot) foot.textContent = "";
    if (empty) {
      empty.textContent = t.total
        ? "None of the songs in this choice has a published grade yet."
        : "We did not sing any songs from this family " + when + ".";
    }
    return;
  }
  const shown = t.avgs.map((a) => Object.assign({}, a, { text: a.avg.toFixed(1) }));
  const low = Math.min(...shown.map((a) => Number(a.text)));
  const lows = shown.filter((a) => Number(a.text) === low).map((a) => a.name);
  if (lowest) {
    lowest.innerHTML = "Lowest: <b>" + esc(lows.join(" and ")) + "</b>";
  }
  host.innerHTML = shown.map((a) => {
    const w = Math.max(0, Math.min(100, ((a.avg - BCC_GRADES.SCORE_MIN) / (BCC_GRADES.SCORE_MAX - BCC_GRADES.SCORE_MIN)) * 100));
    const isLow = Number(a.text) === low;
    return `<div class="catline${isLow ? " low" : ""}" title="${esc(a.full)}">
      <span class="label">${esc(a.name)}</span>
      <span class="meter" aria-hidden="true"><i class="cat" style="width:${w.toFixed(1)}%"></i></span>
      <span class="c">${esc(a.text)}</span>
    </div>`;
  }).join("");
  if (foot) {
    const songWord = t.songs === 1 ? "song" : "songs";
    const timeWord = t.total === 1 ? "time" : "times";
    let text = "Based on " + t.graded + " of " + t.total + " " + timeWord + " sung " + when + " (" + t.songs + " graded " + songWord + ").";
    if (t.graded < t.total) text += " Songs not yet graded are left out.";
    foot.textContent = text;
  }
}

function initCats() {
  const host = document.getElementById("cat-bars");
  if (!host || !mixSongs.length) return;
  const yearSel = document.getElementById("cat-year");
  const famSel = document.getElementById("cat-family");
  const years = catYears();
  if (yearSel) {
    if (years.length) {
      const latest = years[years.length - 1];
      yearSel.innerHTML = `<option value="">All years</option>` + years.map((y) =>
        `<option value="${esc(y)}">${esc(y === latest ? y + " so far" : y)}</option>`).join("");
    } else {
      const wrap = yearSel.closest("label");
      if (wrap) wrap.hidden = true;
    }
    yearSel.addEventListener("change", drawCats);
  }
  if (famSel) {
    famSel.innerHTML = `<option value="">All families</option>` + MIX_FAMILIES.map((f) =>
      `<option value="${esc(f)}">${esc(f)}</option>`).join("");
    famSel.addEventListener("change", drawCats);
  }
  drawCats();
}

/* Setlist grades: one score per service day in data/setlists.json.
   A song's score is the average of its five rubric scores; a set's score is
   the average of its graded songs. A set is scored only when at least 3 of
   every 4 songs in it are graded. Ties go to the more recent set. Needs the
   setlist file; without it the section is hidden. */
const SG_SHOW = 5;
const SG_OCCASION = {
  christmas: "Christmas",
  "good-friday": "Good Friday",
  easter: "Easter",
  pp: "Praise & Prayer",
  retreat: "Retreat",
  "new-year": "New Year’s Eve"
};
const SG_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
let sgSets = [];

function sgSongScore(song) {
  if (!song || song.status !== "graded") return null;
  const scores = song.scores || {};
  if (!BCC_GRADES.DIMENSIONS.every((d) => BCC_GRADES.isScore(scores[d.key]))) return null;
  return BCC_GRADES.DIMENSIONS.reduce((sum, d) => sum + scores[d.key], 0) / BCC_GRADES.DIMENSIONS.length;
}

function sgDate(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || "");
  return Number(m[3]) + " " + SG_MONTHS[Number(m[2]) - 1] + " " + m[1];
}

function sgBuild() {
  const byId = {};
  mixSongs.forEach((song) => { byId[song.id] = song; });
  return mixServices.map((day) => {
    const songs = (day.songs || []).filter((id) => byId[id]).map((id) => {
      const song = byId[id];
      return { song, score: sgSongScore(song) };
    });
    const graded = songs.filter((e) => e.score !== null);
    const avg = graded.length ? graded.reduce((sum, e) => sum + e.score, 0) / graded.length : 0;
    return {
      date: String(day.date || ""),
      year: String(day.date || "").slice(0, 4),
      occasion: day.occasion || "",
      songs,
      graded: graded.length,
      scored: songs.length > 0 && graded.length * 4 >= songs.length * 3,
      avg
    };
  });
}

function sgMeter(avg) {
  const w = Math.max(0, Math.min(100, ((avg - BCC_GRADES.SCORE_MIN) / (BCC_GRADES.SCORE_MAX - BCC_GRADES.SCORE_MIN)) * 100));
  return `<span class="meter" aria-hidden="true"><i class="cat" style="width:${w.toFixed(1)}%"></i></span>`;
}

function sgRow(set) {
  const occ = SG_OCCASION[set.occasion];
  const sub = (occ ? occ + " · " : "") + set.graded + " of " + set.songs.length + " graded";
  const items = set.songs.map((e) => {
    const s = e.song;
    const right = e.score === null ? "" : e.score.toFixed(1);
    return `<li><a href="song.html?id=${encodeURIComponent(s.id)}">
      <span class="t">${esc(s.title)}<span class="cg-tags"><span class="badge ${esc(badgeClass(s))}">${esc(statusLabel(s))}</span></span></span>
      <span class="m">${esc(right)}</span>
    </a></li>`;
  }).join("");
  return `<details class="sgrow">
    <summary aria-label="${esc(sgDate(set.date) + (occ ? ", " + occ : "") + ": " + set.avg.toFixed(1) + " out of 5, " + set.graded + " of " + set.songs.length + " songs graded")}">
      <span class="sg-date">${esc(sgDate(set.date))}<small>${esc(sub)}</small></span>
      ${sgMeter(set.avg)}
      <span class="sg-score">${esc(set.avg.toFixed(1))}</span>
    </summary>
    <ul class="boxsongs cg-songs">${items}</ul>
  </details>`;
}

function drawSetGrades() {
  const yearSel = document.getElementById("sg-year");
  const year = yearSel ? yearSel.value : "";
  const years = catYears();
  const latest = years[years.length - 1];
  const when = year ? (year === latest ? "in " + year + " so far" : "in " + year) : "across all years";
  const inYear = sgSets.filter((s) => !year || s.year === year);
  const scored = inYear.filter((s) => s.scored);
  const best = document.getElementById("sg-best");
  const worst = document.getElementById("sg-worst");
  const summary = document.getElementById("sg-summary");
  const foot = document.getElementById("sg-foot");
  if (!scored.length) {
    if (best) best.innerHTML = "";
    if (worst) worst.innerHTML = "";
    if (summary) summary.textContent = "No set " + when + " has enough graded songs for a score yet.";
    if (foot) foot.textContent = "";
    return;
  }
  const mean = scored.reduce((sum, s) => sum + s.avg, 0) / scored.length;
  if (summary) {
    summary.innerHTML = "Average set " + esc(when) + ": <b>" + esc(mean.toFixed(1)) + " out of 5</b>";
  }
  const newer = (a, b) => b.date.localeCompare(a.date);
  const high = scored.slice().sort((a, b) => b.avg - a.avg || newer(a, b));
  /* With fewer than ten scored sets, split them so no set shows in both lists. */
  const nBest = Math.min(SG_SHOW, Math.ceil(scored.length / 2));
  const topSets = high.slice(0, nBest);
  const rest = high.slice(nBest).sort((a, b) => a.avg - b.avg || newer(a, b));
  const lowSets = rest.slice(0, SG_SHOW);
  if (best) best.innerHTML = topSets.map(sgRow).join("");
  if (worst) worst.innerHTML = lowSets.length ? lowSets.map(sgRow).join("") : `<p class="chart-note">No other sets to compare yet.</p>`;
  if (foot) {
    const left = inYear.length - scored.length;
    const setWord = (n) => n === 1 ? "set" : "sets";
    let text = scored.length + " of " + inYear.length + " " + setWord(inYear.length) + " " + when + " have a score.";
    if (left) text += " The other " + left + " still have too many songs without a grade.";
    text += " Ties go to the more recent set.";
    foot.textContent = text;
  }
}

function initSetGrades() {
  const section = document.getElementById("sg-section");
  if (!section) return;
  if (!mixServices || !mixSongs.length) {
    section.hidden = true;
    return;
  }
  sgSets = sgBuild();
  const yearSel = document.getElementById("sg-year");
  const years = catYears();
  if (yearSel) {
    const latest = years[years.length - 1];
    yearSel.innerHTML = `<option value="">All years</option>` + years.map((y) =>
      `<option value="${esc(y)}">${esc(y === latest ? y + " so far" : y)}</option>`).join("");
    yearSel.addEventListener("change", drawSetGrades);
  }
  drawSetGrades();
}

/* Song age by set. A song's age is the year of the set minus the year its
   words were written (BCC_GRADES.wordsYear). A set's age is the median of
   its songs' ages, shown as its "average age", so one very old hymn does not
   swamp a set. The average
   song age is the median across every song use in the chosen year. Lists
   the most vintage and most modern sets, with the same Year dropdown and
   split rule as Setlist grades. */
let saSets = [];

function saMedian(nums) {
  if (!nums.length) return 0;
  const a = nums.slice().sort((x, y) => x - y);
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

function saYears(n) {
  const r = Math.round(n);
  return r + (r === 1 ? " year" : " years");
}

function saBuild() {
  const byId = {};
  mixSongs.forEach((song) => { byId[song.id] = song; });
  return mixServices.map((day) => {
    const year = String(day.date || "").slice(0, 4);
    const sungIn = Number(year);
    const songs = (day.songs || []).filter((id) => byId[id]).map((id) => {
      const song = byId[id];
      const words = BCC_GRADES.wordsYear(song);
      return { song, words, age: words ? Math.max(0, sungIn - words.year) : null };
    });
    const dated = songs.filter((e) => e.age !== null);
    const byYear = dated.slice().sort((a, b) => a.words.year - b.words.year);
    return {
      date: String(day.date || ""),
      year,
      occasion: day.occasion || "",
      songs,
      ages: dated.map((e) => e.age),
      age: saMedian(dated.map((e) => e.age)),
      oldest: byYear.length ? byYear[0].words.label : "",
      newest: byYear.length ? byYear[byYear.length - 1].words.label : ""
    };
  }).filter((s) => s.ages.length && /^\d{4}$/.test(s.year));
}

function saRow(set) {
  const occ = SG_OCCASION[set.occasion];
  const n = set.songs.length;
  const sub = (occ ? occ + " · " : "") + n + (n === 1 ? " song" : " songs");
  const span = set.oldest === set.newest ? "Written " + set.oldest : "Written " + set.oldest + " to " + set.newest;
  const age = Math.round(set.age);
  const items = set.songs.map((e) => {
    const s = e.song;
    return `<li><a href="song.html?id=${encodeURIComponent(s.id)}">
      <span class="t">${esc(s.title)}</span>
      <span class="m">${esc(e.words ? e.words.label : "")}</span>
    </a></li>`;
  }).join("");
  return `<details class="sgrow">
    <summary aria-label="${esc(sgDate(set.date) + (occ ? ", " + occ : "") + ": average age " + saYears(set.age) + ", " + span.toLowerCase())}">
      <span class="sg-date">${esc(sgDate(set.date))}<small>${esc(sub)}</small></span>
      <span class="sa-span">${esc(span)}</span>
      <span class="sg-score">${esc(age)}</span>
    </summary>
    <ul class="boxsongs cg-songs">${items}</ul>
  </details>`;
}

function drawSongAge() {
  const yearSel = document.getElementById("sa-year");
  const year = yearSel ? yearSel.value : "";
  const years = catYears();
  const latest = years[years.length - 1];
  const when = year ? (year === latest ? "in " + year + " so far" : "in " + year) : "across all years";
  const inYear = saSets.filter((s) => !year || s.year === year);
  const oldEl = document.getElementById("sa-old");
  const newEl = document.getElementById("sa-new");
  const summary = document.getElementById("sa-summary");
  const extremes = document.getElementById("sa-extremes");
  const foot = document.getElementById("sa-foot");
  if (!inYear.length) {
    if (oldEl) oldEl.innerHTML = "";
    if (newEl) newEl.innerHTML = "";
    if (summary) summary.textContent = "No sets " + when + " yet.";
    if (extremes) extremes.textContent = "";
    if (foot) foot.textContent = "";
    return;
  }
  const uses = [];
  inYear.forEach((s) => { s.ages.forEach((a) => uses.push(a)); });
  const typical = saMedian(uses);
  const mean = uses.reduce((sum, a) => sum + a, 0) / uses.length;
  if (summary) {
    /* Rounding the median up or to nearest keeps "that old or younger" true. */
    summary.innerHTML = "Average song age " + esc(when) + ": <b>" + esc(saYears(typical)) + "</b>. At least half the songs we sang " + esc(when) + " were that old or younger.";
  }
  const setWord = (n) => n === 1 ? "set" : "sets";
  const allNew = inYear.filter((s) => s.songs.every((e) => e.words && e.words.year >= 2000)).length;
  const allOld = inYear.filter((s) => s.songs.every((e) => e.words && e.words.year < 1970)).length;
  if (extremes) {
    extremes.textContent =
      (allNew ? allNew + " of " + inYear.length + " " + setWord(inYear.length) : "None of the " + inYear.length + " " + setWord(inYear.length)) +
      " had only songs written in 2000 or later, and " +
      (allOld ? allOld + " had only songs written before 1970." : "none had only songs written before 1970.");
  }
  const newer = (a, b) => b.date.localeCompare(a.date);
  const oldFirst = inYear.slice().sort((a, b) => b.age - a.age || newer(a, b));
  /* With fewer than ten sets, split them so no set shows in both lists. */
  const nOld = Math.min(SG_SHOW, Math.ceil(inYear.length / 2));
  const oldSets = oldFirst.slice(0, nOld);
  const newSets = oldFirst.slice(nOld).sort((a, b) => a.age - b.age || newer(a, b)).slice(0, SG_SHOW);
  if (oldEl) oldEl.innerHTML = oldSets.map(saRow).join("");
  if (newEl) newEl.innerHTML = newSets.length ? newSets.map(saRow).join("") : `<p class="chart-note">No other sets to compare yet.</p>`;
  if (foot) {
    foot.textContent = "This covers " + uses.length + " songs sung in " + inYear.length + " " + setWord(inYear.length) + " " + when +
      ". Adding up every age and dividing instead would give " + saYears(mean) + ". Ties go to the more recent set.";
  }
}

/* Five fun facts across every year of setlists: the oldest and newest
   songs we sing, how soon songs written since the setlists began reached
   a set, Christmas sets against the rest, how new each grade's songs are, and the decade we sing most. */
function saFacts() {
  const host = document.getElementById("sa-facts");
  if (!host) return;
  const byId = {};
  mixSongs.forEach((song) => { byId[song.id] = song; });
  const first = {};
  const christmas = [];
  const rest = [];
  const decades = {};
  let total = 0;
  const startYear = Number(String((mixServices[0] || {}).date || "").slice(0, 4)) || null;
  mixServices.forEach((day) => {
    const sungIn = Number(String(day.date || "").slice(0, 4));
    (day.songs || []).forEach((id) => {
      const song = byId[id];
      const words = BCC_GRADES.wordsYear(song);
      if (!words || !sungIn) return;
      if (!first[id] || String(day.date) < first[id]) first[id] = String(day.date);
      const age = Math.max(0, sungIn - words.year);
      (day.occasion === "christmas" ? christmas : rest).push(age);
      const dec = words.year < 1900 ? "before 1900" : "the " + Math.floor(words.year / 10) * 10 + "s";
      decades[dec] = (decades[dec] || 0) + 1;
      total++;
    });
  });
  const sung = Object.keys(first).map((id) => ({ song: byId[id], words: BCC_GRADES.wordsYear(byId[id]), first: first[id] }));
  if (!sung.length) { host.innerHTML = ""; return; }
  const link = (s) => `<a href="song.html?id=${encodeURIComponent(s.id)}">${esc(s.title)}</a>`;
  const items = [];
  /* Oldest and newest. Ties for newest go to the song we started singing most recently. */
  const byAge = sung.slice().sort((a, b) => a.words.year - b.words.year || b.first.localeCompare(a.first));
  const oldest = byAge[0];
  const newestYear = byAge[byAge.length - 1].words.year;
  const newest = byAge.filter((e) => e.words.year === newestYear).sort((a, b) => b.first.localeCompare(a.first))[0];
  items.push(`<b>Oldest and newest:</b> the oldest song we sing is ${link(oldest.song)} (words ${esc(oldest.words.label)}), and the newest is ${link(newest.song)} (${esc(newest.words.label)}), first sung ${esc(sgDate(newest.first))}.`);
  /* How fast new songs reach us: only songs written after the setlists began. */
  if (startYear) {
    const fresh = sung.filter((e) => e.words.year > startYear);
    if (fresh.length) {
      const lags = fresh.map((e) => Math.max(0, Number(e.first.slice(0, 4)) - e.words.year));
      const lag = Math.round(saMedian(lags));
      const same = lags.filter((l) => l === 0).length;
      items.push(`<b>How fast new songs reach us:</b> of the ${fresh.length} songs written since ${startYear + 1}, half were in a set within ${lag === 0 ? "the year they came out" : esc(saYears(lag))}, and ${same} were sung the same year they came out.`);
    }
  }
  /* Christmas against the rest. */
  if (christmas.length && rest.length) {
    items.push(`<b>Christmas and the rest:</b> the average song at a Christmas service is ${esc(saYears(saMedian(christmas)))} old, against ${esc(saYears(saMedian(rest)))} for every other set.`);
  }
  /* Grades and age: each graded song in the catalog once, sung or not, so
     the counts match the grade chart. For each grade, the newest year that
     at least half its songs were written in or after, so "at least half
     were written in 2011 or later" is true as written. */
  const grades = BCC_GRADES.OVERALL_LABELS.map((label) => {
    const years = mixSongs.filter((s) => s.status === "graded" && s.recommendation === label)
      .map((s) => BCC_GRADES.wordsYear(s)).filter(Boolean)
      .map((w) => w.year).sort((a, b) => b - a);
    return { label, count: years.length, half: years[Math.ceil(years.length / 2) - 1] };
  }).filter((g) => g.count);
  if (grades.length) {
    const newestYear = Math.max(...grades.map((g) => g.half));
    const oldestYear = Math.min(...grades.map((g) => g.half));
    const names = (list) => {
      const n = list.map((g) => g.label);
      return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n[0];
    };
    const newest = grades.filter((g) => g.half === newestYear);
    const oldest = grades.filter((g) => g.half === oldestYear);
    const lead = newestYear === oldestYear
      ? "every grade has about the same mix of old and new songs."
      : "the " + names(newest) + " songs lean newest, and the " + names(oldest) + " songs lean oldest.";
    const lines = grades.map((g) => `<li><span class="badge ${esc(BCC_GRADES.LABEL_META[g.label].cls)}">${esc(g.label)}</span>: ${g.count === 1 ? "our 1 song was" : "at least half of our " + g.count + " songs were"} written in ${esc(String(g.half))} or later</li>`);
    items.push(`<b>Grades and age:</b> ${esc(lead)}<ul class="sa-grade-ages">${lines.join("")}</ul>`);
  }
  /* The decade we sing most. */
  const top = Object.keys(decades).sort((a, b) => decades[b] - decades[a])[0];
  if (top) {
    const pct = Math.round((decades[top] / total) * 100);
    const what = top === "before 1900" ? "songs written before 1900" : "songs written in " + top;
    items.push(`<b>Our favorite decade:</b> ${esc(what)} make up ${pct}% of everything we sang (${decades[top].toLocaleString("en-US")} of ${total.toLocaleString("en-US")}).`);
  }
  host.innerHTML = items.map((h) => `<li>${h}</li>`).join("");
}

function initSongAge() {
  const section = document.getElementById("sa-section");
  if (!section) return;
  if (!mixServices || !mixSongs.length || typeof BCC_GRADES.wordsYear !== "function") {
    section.hidden = true;
    return;
  }
  saSets = saBuild();
  saFacts();
  const yearSel = document.getElementById("sa-year");
  const years = catYears();
  if (yearSel) {
    const latest = years[years.length - 1];
    yearSel.innerHTML = `<option value="">All years</option>` + years.map((y) =>
      `<option value="${esc(y)}">${esc(y === latest ? y + " so far" : y)}</option>`).join("");
    yearSel.addEventListener("change", drawSongAge);
  }
  drawSongAge();
}

/* Grades by family and era: two grids, one row per family or era, one
   column per overall label plus "Not graded yet". Each cell prints its
   count and is shaded by its share of the row, so small and large families
   compare fairly. "Each song once" counts songs; "Times sung" adds up
   timesLogged. Tapping a count lists those songs under the grid. */
const GRID_SHORT = {
  "Excellent / Prefer": "Prefer",
  "Strong": "Strong",
  "Acceptable with notes": "Accept­able",
  "Weak": "Weak",
  "Avoid": "Avoid"
};
GRID_SHORT[MIX_NOT_GRADED] = "Not yet";
let gridCount = "songs";
const gridOpen = { family: null, era: null };

function gridRows(mode) {
  if (mode === "family") return MIX_FAMILIES;
  return BCC_GRADES.ERAS;
}

function gridTally(mode) {
  const cols = mixGroups("grade");
  const rows = {};
  mixSongs.forEach((song) => {
    const r = mixKey(song, mode);
    const c = mixKey(song, "grade");
    rows[r] = rows[r] || {};
    rows[r][c] = rows[r][c] || [];
    rows[r][c].push(song);
  });
  return { cols, rows };
}

function gridValue(songs) {
  if (!songs || !songs.length) return 0;
  if (gridCount === "uses") return songs.reduce((sum, s) => sum + (Number(s.timesLogged) || 0), 0);
  return songs.length;
}

function gridUnit(n) {
  if (gridCount === "uses") return n === 1 ? "time sung" : "times sung";
  return n === 1 ? "song" : "songs";
}

function drawGrid(mode) {
  const host = document.getElementById("xg-" + mode);
  if (!host) return;
  const t = gridTally(mode);
  const rowNames = gridRows(mode).filter((r) => t.rows[r]);
  const head = t.cols.map((c) => `<th scope="col" title="${esc(c.name)}">
      <span class="xg-chip ${esc(c.cls)}" aria-hidden="true">${esc(GRID_SHORT[c.name] || c.name)}</span><span class="vh">${esc(c.name)}</span>
    </th>`).join("");
  const body = rowNames.map((r) => {
    const cells = t.rows[r];
    const total = t.cols.reduce((sum, c) => sum + gridValue(cells[c.name]), 0);
    const tds = t.cols.map((c) => {
      const n = gridValue(cells[c.name]);
      if (!n) return `<td><span class="xg-cell zero">0</span></td>`;
      const share = total ? n / total : 0;
      /* Capped so the dark number stays readable; 60% of a row or more gets the darkest shade. */
      const alpha = (0.08 + 0.62 * Math.min(1, share / 0.6)).toFixed(2);
      const open = gridOpen[mode] && gridOpen[mode].row === r && gridOpen[mode].col === c.name;
      const label = r + ", " + c.name + ": " + n + " " + gridUnit(n) + ", " + pctText(n, total) + " of the row";
      return `<td><button type="button" class="xg-cell" style="--xg-a:${alpha}" data-row="${esc(r)}" data-col="${esc(c.name)}" aria-pressed="${open ? "true" : "false"}" aria-label="${esc(label)}" title="${esc(pctText(n, total) + " of " + r)}">${n}</button></td>`;
    }).join("");
    return `<tr><th scope="row">${esc(r)}<small>${total} ${esc(gridUnit(total))}</small></th>${tds}</tr>`;
  }).join("");
  const first = mode === "family" ? "Family" : "Era";
  host.innerHTML = `<table class="xg-table">
    <thead><tr><th scope="col" class="xg-corner">${first}</th>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table>`;
  drawGridList(mode, t);
}

function drawGridList(mode, tally) {
  const host = document.getElementById("xg-" + mode + "-list");
  if (!host) return;
  const pick = gridOpen[mode];
  const songs = pick && tally.rows[pick.row] ? (tally.rows[pick.row][pick.col] || []) : [];
  if (!pick || !songs.length) {
    gridOpen[mode] = null;
    host.innerHTML = "";
    return;
  }
  const sorted = songs.slice().sort((a, b) => (b.timesLogged || 0) - (a.timesLogged || 0) || a.title.localeCompare(b.title));
  host.innerHTML = `<div class="xg-list-head">
      <h3>${esc(pick.row)} · ${esc(pick.col)}<small>${sorted.length} ${sorted.length === 1 ? "song" : "songs"}</small></h3>
      <button type="button" class="xg-close" data-close-grid="${esc(mode)}">Close</button>
    </div>
    <ul class="boxsongs">${sorted.map((s) => {
      const last = lastYear(s);
      return `<li><a href="song.html?id=${encodeURIComponent(s.id)}">
        <span class="t">${esc(s.title)}</span>
        <span class="m">${esc(timesText(s.timesLogged || 0))}${last ? "<br>last " + esc(last) : ""}</span>
      </a></li>`;
    }).join("")}</ul>`;
}

function drawGrids() {
  drawGrid("family");
  drawGrid("era");
  const note = document.getElementById("xg-note");
  if (note) {
    note.textContent = gridCount === "uses"
      ? "Each row is one song family or one era of writing. Numbers are times sung, so the songs we sing most weigh most. Darker cells hold a bigger share of their row."
      : "Each row is one song family or one era of writing. Numbers are songs, each counted once. Darker cells hold a bigger share of their row.";
  }
}

function initGrids() {
  const fam = document.getElementById("xg-family");
  if (!fam || !mixSongs.length) return;
  const buttons = document.querySelectorAll(".mix-switch button[data-xg]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      gridCount = btn.getAttribute("data-xg");
      buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      drawGrids();
    });
  });
  ["family", "era"].forEach((mode) => {
    const grid = document.getElementById("xg-" + mode);
    const list = document.getElementById("xg-" + mode + "-list");
    if (grid) {
      grid.addEventListener("click", (e) => {
        const btn = e.target.closest("button.xg-cell");
        if (!btn) return;
        const row = btn.getAttribute("data-row");
        const col = btn.getAttribute("data-col");
        const cur = gridOpen[mode];
        gridOpen[mode] = cur && cur.row === row && cur.col === col ? null : { row, col };
        drawGrid(mode);
        const again = gridOpen[mode] && list ? list.querySelector("h3") : null;
        if (again) list.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    }
    if (list) {
      list.addEventListener("click", (e) => {
        if (!e.target.closest("[data-close-grid]")) return;
        const was = gridOpen[mode];
        gridOpen[mode] = null;
        drawGrid(mode);
        if (was && grid) {
          const back = [...grid.querySelectorAll("button.xg-cell")].find((b) =>
            b.getAttribute("data-row") === was.row && b.getAttribute("data-col") === was.col);
          if (back) back.focus();
        }
      });
    }
  });
  drawGrids();
}

/* Coming and going: one row per calendar year.
   New: first sung that year (not counted for the first year of setlists).
   Back: sung that year after missing the two calendar years before it, and
   sung at some point before that gap.
   Last sung: not sung after that year (not counted for the latest year).
   Years come from data/setlists.json, falling back to yearsSeen. A song
   whose every use was a Christmas service gets a "Christmas only" tag. */
const CG_COLS = [
  { key: "new", name: "New", long: "New that year" },
  { key: "back", name: "Back", long: "Back after a break" },
  { key: "last", name: "Last sung", long: "Last sung that year" }
];
let cgData = null;
let cgOpen = null;

function cgBuild() {
  const byId = {};
  mixSongs.forEach((song) => { byId[song.id] = song; });
  const perSong = {};
  const occasions = {};
  if (mixServices) {
    mixServices.forEach((day) => {
      const y = String(day.date || "").slice(0, 4);
      (day.songs || []).forEach((id) => {
        if (!byId[id]) return;
        perSong[id] = perSong[id] || {};
        perSong[id][y] = (perSong[id][y] || 0) + 1;
        occasions[id] = occasions[id] || {};
        occasions[id][day.occasion || "sunday"] = true;
      });
    });
  } else {
    mixSongs.forEach((song) => {
      (String(song.yearsSeen || "").match(/\d{4}/g) || []).forEach((y) => {
        perSong[song.id] = perSong[song.id] || {};
        perSong[song.id][y] = perSong[song.id][y] || 0;
      });
    });
  }
  const allYears = {};
  Object.keys(perSong).forEach((id) => Object.keys(perSong[id]).forEach((y) => { allYears[y] = true; }));
  const years = Object.keys(allYears).map(Number).sort((a, b) => a - b);
  if (!years.length) return null;
  const first = years[0];
  const latest = years[years.length - 1];
  const cells = {};
  years.forEach((y) => { cells[y] = { new: [], back: [], last: [] }; });
  Object.keys(perSong).forEach((id) => {
    const sung = Object.keys(perSong[id]).map(Number).sort((a, b) => a - b);
    const song = byId[id];
    const xmas = occasions[id] && Object.keys(occasions[id]).length === 1 && occasions[id].christmas;
    const entry = (y, extra) => Object.assign({ song, xmas: !!xmas, years: sung, counts: perSong[id], year: y }, extra || {});
    if (sung[0] > first) cells[sung[0]].new.push(entry(sung[0]));
    const end = sung[sung.length - 1];
    if (end < latest) cells[end].last.push(entry(end));
    for (let i = 1; i < sung.length; i++) {
      if (sung[i] - sung[i - 1] >= 3) cells[sung[i]].back.push(entry(sung[i], { before: sung[i - 1] }));
    }
  });
  return { years, first, latest, cells };
}

/* Which cells have no meaningful count: no New in the first year, no Back
   until two full years of setlists lie behind it, no Last sung in the latest year. */
function cgBlank(key, y) {
  if (!cgData) return true;
  if (key === "new") return y === cgData.first;
  if (key === "back") return y < cgData.first + 3;
  return y === cgData.latest;
}

function cgYearLabel(y) {
  return cgData && y === cgData.latest ? y + " so far" : String(y);
}

function cgTimes(entry) {
  const n = entry.counts[entry.year];
  return mixServices && n ? timesText(n) + " in " + entry.year : "";
}

function cgMeta(key, entry) {
  const totalUses = Object.keys(entry.counts).reduce((sum, y) => sum + (entry.counts[y] || 0), 0);
  if (key === "last") {
    const span = entry.years[0] === entry.year ? "only " + entry.year : entry.years[0] + " to " + entry.year;
    const total = mixServices ? totalUses : Number(entry.song.timesLogged) || 0;
    return esc(timesText(total) + " in all") + "<br>" + esc(span);
  }
  if (key === "back") {
    const times = cgTimes(entry);
    return (times ? esc(times) + "<br>" : "") + esc("before that, " + entry.before);
  }
  return esc(cgTimes(entry) || "first sung " + entry.year);
}

function cgSort(key, list) {
  const total = (e) => Object.keys(e.counts).reduce((sum, y) => sum + (e.counts[y] || 0), 0) || Number(e.song.timesLogged) || 0;
  const score = key === "last" ? total : (e) => e.counts[e.year] || 0;
  return list.slice().sort((a, b) => score(b) - score(a) || a.song.title.localeCompare(b.song.title));
}

function drawComing() {
  const host = document.getElementById("cg-grid");
  if (!host || !cgData) return;
  const head = CG_COLS.map((c) => `<th scope="col" title="${esc(c.long)}">${esc(c.name)}</th>`).join("");
  const body = cgData.years.slice().reverse().map((y) => {
    const tds = CG_COLS.map((c) => {
      if (cgBlank(c.key, y)) {
        return `<td><span class="xg-cell zero cg-blank" title="Not counted for this year"><span aria-hidden="true">–</span><span class="vh">Not counted</span></span></td>`;
      }
      const n = cgData.cells[y][c.key].length;
      if (!n) return `<td><span class="xg-cell zero">0</span></td>`;
      const open = cgOpen && cgOpen.year === y && cgOpen.key === c.key;
      const label = cgYearLabel(y) + ", " + c.long + ": " + n + (n === 1 ? " song" : " songs");
      return `<td><button type="button" class="xg-cell cg-${esc(c.key)}" data-year="${y}" data-key="${esc(c.key)}" aria-pressed="${open ? "true" : "false"}" aria-label="${esc(label)}">${n}</button></td>`;
    }).join("");
    return `<tr><th scope="row">${esc(cgYearLabel(y))}</th>${tds}</tr>`;
  }).join("");
  host.innerHTML = `<table class="xg-table cg-table">
    <thead><tr><th scope="col" class="xg-corner">Year</th>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table>`;
  drawComingList();
}

function drawComingList() {
  const host = document.getElementById("cg-list");
  if (!host) return;
  const list = cgOpen && cgData && cgData.cells[cgOpen.year] ? cgData.cells[cgOpen.year][cgOpen.key] : [];
  if (!cgOpen || !list.length) {
    cgOpen = null;
    host.innerHTML = "";
    return;
  }
  const key = cgOpen.key;
  const y = cgOpen.year;
  const title = key === "new" ? "New in " + cgYearLabel(y)
    : key === "back" ? "Back after a break in " + cgYearLabel(y)
      : "Last sung in " + y;
  const sorted = cgSort(key, list);
  host.innerHTML = `<div class="xg-list-head">
      <h3>${esc(title)}<small>${sorted.length} ${sorted.length === 1 ? "song" : "songs"}</small></h3>
      <button type="button" class="xg-close" data-close-cg>Close</button>
    </div>
    <ul class="boxsongs cg-songs">${sorted.map((e) => {
      const s = e.song;
      const xmas = e.xmas ? `<span class="badge cg-xmas">Christmas only</span>` : "";
      return `<li><a href="song.html?id=${encodeURIComponent(s.id)}">
        <span class="t">${esc(s.title)}<span class="cg-tags"><span class="badge ${esc(badgeClass(s))}">${esc(statusLabel(s))}</span>${xmas}</span></span>
        <span class="m">${cgMeta(key, e)}</span>
      </a></li>`;
    }).join("")}</ul>`;
  showFirst(host.querySelector("ul.cg-songs"));
}

function initComing() {
  const host = document.getElementById("cg-grid");
  if (!host || !mixSongs.length) return;
  cgData = cgBuild();
  if (!cgData) return;
  const list = document.getElementById("cg-list");
  host.addEventListener("click", (e) => {
    const btn = e.target.closest("button.xg-cell");
    if (!btn) return;
    const year = Number(btn.getAttribute("data-year"));
    const key = btn.getAttribute("data-key");
    cgOpen = cgOpen && cgOpen.year === year && cgOpen.key === key ? null : { year, key };
    drawComing();
    if (cgOpen && list) list.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  if (list) {
    list.addEventListener("click", (e) => {
      if (!e.target.closest("[data-close-cg]")) return;
      const was = cgOpen;
      cgOpen = null;
      drawComing();
      if (was) {
        const back = [...host.querySelectorAll("button.xg-cell")].find((b) =>
          Number(b.getAttribute("data-year")) === was.year && b.getAttribute("data-key") === was.key);
        if (back) back.focus();
      }
    });
  }
  const foot = document.getElementById("cg-foot");
  if (foot) {
    const start = mixServices && mixServices.length ? String(mixServices[0].date || "").slice(0, 4) : String(cgData.first);
    foot.textContent = "Setlists start in " + start + ", so that year has no New count, and Back starts in " + (cgData.first + 3) + ". " +
      cgData.latest + " has no Last sung count because the year is not over. " +
      "A song last sung a year or two ago has not necessarily dropped out: many songs come back after a gap of several years. " +
      "Songs we have only sung at Christmas are tagged so they are not mistaken for songs we have let go.";
  }
  drawComing();
}

/* Long lists (Rotation health, Coming and going, Most sung writers) show
   their first LIST_SHOW rows. A "Show all" button at the foot of the list
   shows the rest and moves focus to the first row it revealed. The button
   sits inside the list, so it hides with the list when a switch hides it.
   Printing shows every row (style.css). */
const LIST_SHOW = 5;

function showFirst(host) {
  if (!host) return;
  const rows = [...host.children].filter((el) => !el.classList.contains("show-all-row"));
  if (rows.length <= LIST_SHOW) return;
  rows.slice(LIST_SHOW).forEach((el) => el.classList.add("more-hide"));
  const row = document.createElement(host.tagName === "UL" ? "li" : "div");
  row.className = "show-all-row";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "show-all";
  btn.textContent = "Show all " + rows.length;
  btn.addEventListener("click", () => {
    rows.forEach((el) => el.classList.remove("more-hide"));
    row.remove();
    const next = rows[LIST_SHOW].querySelector("a, summary");
    if (next) next.focus();
  });
  row.appendChild(btn);
  host.appendChild(row);
}

/* Rotation health. "Last 12 months" runs back one year from asOf in
   data/setlists.json, not from today, so the lists only change when the
   setlists are refreshed. Most sung: the top 10 by days sung in that window,
   ties going to the song sung more recently. Not sung in over a year:
   Excellent / Prefer and Strong songs whose last day is a year or more
   before asOf, most sung overall first. Songs whose every day was a Christmas
   service, or whose every day was Good Friday or Easter, are left off that
   list because they only come round once a year. Needs the setlist file;
   without it the section is hidden. */
const ROT_TOP = 10;
/* The 12-month top list and the set-aside list, kept for the highlights. */
let rotSummary = null;
const ROT_GOOD = ["Excellent / Prefer", "Strong"];

function rotSeason(occasions) {
  const kinds = Object.keys(occasions);
  if (!kinds.length) return "";
  if (kinds.every((k) => k === "christmas")) return "christmas";
  if (kinds.every((k) => k === "easter" || k === "good-friday")) return "easter";
  return "";
}

function rotItem(song, meta) {
  return `<li><a href="song.html?id=${encodeURIComponent(song.id)}">
    <span class="t">${esc(song.title)}<span class="cg-tags"><span class="badge ${esc(badgeClass(song))}">${esc(statusLabel(song))}</span></span></span>
    <span class="m">${meta}</span>
  </a></li>`;
}

/* Most sung: last 12 months or all time. Both lists are drawn; the switch shows one. */
function initRotationSwitch() {
  const buttons = document.querySelectorAll(".mix-switch button[data-rot]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-rot");
      buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      ["top", "all"].forEach((m) => {
        const list = document.getElementById("rot-" + m);
        if (list) list.hidden = m !== mode;
      });
    });
  });
}

function initRotation() {
  const section = document.getElementById("rot-section");
  if (!section) return;
  const m = String(mixAsOf).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!mixServices || !mixSongs.length || !m) {
    section.hidden = true;
    return;
  }
  /* One year before asOf. A leap day (29 Feb) steps back to 28 Feb, so the
     date is always real. */
  const back = new Date(Date.UTC(Number(m[1]) - 1, Number(m[2]) - 1, Number(m[3])));
  if (back.getUTCMonth() !== Number(m[2]) - 1) back.setUTCDate(0);
  const cutoff = back.toISOString().slice(0, 10);
  const fromDay = new Date(back.getTime());
  fromDay.setUTCDate(fromDay.getUTCDate() + 1);
  const from = fromDay.toISOString().slice(0, 10);
  const byId = {};
  mixSongs.forEach((song) => { byId[song.id] = song; });
  const per = {};
  mixServices.forEach((day) => {
    const date = String(day.date || "");
    if (date > mixAsOf) return;
    (day.songs || []).forEach((id) => {
      if (!byId[id]) return;
      const p = per[id] = per[id] || { song: byId[id], total: 0, recent: 0, last: "", occasions: {} };
      p.total += 1;
      if (date > cutoff) p.recent += 1;
      if (date > p.last) p.last = date;
      p.occasions[day.occasion || "sunday"] = true;
    });
  });
  const all = Object.keys(per).map((id) => per[id]);
  const top = all.filter((p) => p.recent > 0)
    .sort((a, b) => b.recent - a.recent || b.last.localeCompare(a.last) || a.song.title.localeCompare(b.song.title))
    .slice(0, ROT_TOP);
  const good = all.filter((p) => p.song.status === "graded" && ROT_GOOD.indexOf(p.song.recommendation) !== -1 && p.last <= cutoff);
  const seasonal = good.filter((p) => rotSeason(p.occasions));
  const gone = good.filter((p) => !rotSeason(p.occasions))
    .sort((a, b) => b.total - a.total || a.last.localeCompare(b.last) || a.song.title.localeCompare(b.song.title));
  rotSummary = { top, gone };
  const topHost = document.getElementById("rot-top");
  if (topHost) {
    topHost.innerHTML = top.map((p) => rotItem(p.song,
      esc(timesText(p.recent)) + "<br>last " + esc(sgDate(p.last)))).join("");
    showFirst(topHost);
  }
  /* All time: every day since 2018, same tie rule as the 12-month list. */
  const allTime = all.slice()
    .sort((a, b) => b.total - a.total || b.last.localeCompare(a.last) || a.song.title.localeCompare(b.song.title))
    .slice(0, ROT_TOP);
  const allHost = document.getElementById("rot-all");
  if (allHost) {
    allHost.innerHTML = allTime.map((p) => rotItem(p.song,
      esc(timesText(p.total)) + "<br>last " + esc(sgDate(p.last)))).join("");
    showFirst(allHost);
  }
  const goneHost = document.getElementById("rot-gone");
  if (goneHost) {
    goneHost.innerHTML = gone.length
      ? gone.map((p) => rotItem(p.song,
        "last " + esc(sgDate(p.last)) + "<br>" + esc(timesText(p.total) + " in all"))).join("")
      : `<li class="rot-none">None right now.</li>`;
    showFirst(goneHost);
  }
  const note = document.getElementById("rot-note");
  if (note) {
    note.textContent = "The last 12 months run from " +
      sgDate(from) + " to " + sgDate(mixAsOf) + ". A song counts once for each day we sang it.";
  }
  const foot = document.getElementById("rot-foot");
  if (foot) {
    let text = "Ties in the top 10 go to the song sung more recently.";
    if (seasonal.length) {
      const xmas = seasonal.filter((p) => rotSeason(p.occasions) === "christmas").length;
      const easter = seasonal.length - xmas;
      const parts = [];
      if (xmas) parts.push(xmas + (xmas === 1 ? " song" : " songs") + " sung only at Christmas");
      if (easter) parts.push(easter + (easter === 1 ? " song" : " songs") + " sung only at Good Friday or Easter");
      text += " Left off the second list: " + parts.join(" and ") + ", since " + (seasonal.length === 1 ? "it comes" : "they come") + " round once a year.";
    }
    foot.textContent = text;
  }
}

/* At a glance: short sentences at the top of Overview, each linking to the
   section or page that explains it. Teddy approved the original wording on
   8 Dec 2026. The wording describes what we sing; it does not tell anyone
   what to sing. Like Rotation health, everything follows asOf in
   data/setlists.json.
   1. Share of times sung this year that were Excellent / Prefer or Strong,
      with last year's share.
   2. Songs whose copyrightAdmin names Bethel, Hillsong, or Elevation, with
      their share of logged uses and this year's uses. Links to ccli.html.
   3. Weak or Avoid songs in the 12-month top 10 (Rotation health).
   4. Excellent / Prefer and Strong songs not sung in over a year.
   5. New and Back counts for this year (Coming and going). */
const HL_GOOD = ["Excellent / Prefer", "Strong"];
const HL_WEAK = ["Weak", "Avoid"];

function hlJoin(items) {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return items[0] + " and " + items[1];
  return items.slice(0, -1).join(", ") + ", and " + items[items.length - 1];
}

function hlYearShare(year) {
  let total = 0;
  let good = 0;
  const byId = {};
  mixSongs.forEach((song) => { byId[song.id] = song; });
  mixServices.forEach((day) => {
    const date = String(day.date || "");
    if (date > mixAsOf || date.slice(0, 4) !== String(year)) return;
    (day.songs || []).forEach((id) => {
      const song = byId[id];
      if (!song) return;
      total += 1;
      if (song.status === "graded" && HL_GOOD.indexOf(song.recommendation) !== -1) good += 1;
    });
  });
  return total ? Math.round((good / total) * 100) : null;
}

/* copyrightAdmin is a string or a list of strings from the SongSelect line.
   A Bethel, Hillsong, or Elevation name in that field is the credit this
   bullet counts. Matching is case-insensitive. */
const HL_BANNED_ADMIN = /bethel|hillsong|elevation/i;

function hlAdminNames(song) {
  const raw = song.copyrightAdmin;
  if (raw == null) return [];
  return (Array.isArray(raw) ? raw : [raw]).map((x) => String(x).trim()).filter(Boolean);
}

function hlHasBannedAdmin(song) {
  return hlAdminNames(song).some((name) => HL_BANNED_ADMIN.test(name));
}

function hlBannedCreditItem(year, yearText) {
  const banned = {};
  let n = 0;
  mixSongs.forEach((song) => {
    if (!hlHasBannedAdmin(song)) return;
    banned[song.id] = true;
    n += 1;
  });
  let allUses = 0;
  let bannedUses = 0;
  let yearUses = 0;
  mixServices.forEach((day) => {
    const date = String(day.date || "");
    if (date > mixAsOf) return;
    const inYear = date.slice(0, 4) === String(year);
    (day.songs || []).forEach((id) => {
      allUses += 1;
      if (!banned[id]) return;
      bannedUses += 1;
      if (inYear) yearUses += 1;
    });
  });
  const pct = allUses ? Math.round((bannedUses / allUses) * 100) : 0;
  const yearBit = yearUses === 0 ? "none in " + yearText : yearUses + " in " + yearText;
  const verb = n === 1 ? "carries" : "carry";
  return {
    href: "ccli.html",
    text: n + " of " + mixSongs.length + " songs " + verb +
      " a Bethel, Hillsong, or Elevation credit (" + pct + "% of all logged uses; " + yearBit + ")."
  };
}

function hlItemHref(href) {
  /* Same-page hashes keep this page's path and query. A page link such as
     ccli.html must stay a page link, or the <base> tag would not resolve it. */
  if (/\.html(?:$|[?#])/i.test(href)) return href;
  return location.pathname + location.search + "#" + href;
}

function initHighlights() {
  const section = document.getElementById("hl-section");
  const host = document.getElementById("hl-list");
  if (!section || !host || !mixServices || !rotSummary || !cgData) return;
  const year = cgData.latest;
  const yearText = year + " so far";
  const items = [];

  const now = hlYearShare(year);
  if (now !== null) {
    const before = hlYearShare(year - 1);
    items.push({
      href: "year-by-year",
      text: now + "% of what we sang in " + yearText + " was Excellent / Prefer or Strong" +
        (before === null ? "." : " (" + before + "% in " + (year - 1) + ").")
    });
  }

  items.push(hlBannedCreditItem(year, yearText));

  const weak = rotSummary.top.filter((p) => p.song.status === "graded" && HL_WEAK.indexOf(p.song.recommendation) !== -1);
  items.push({
    href: "rot-section",
    text: weak.length
      ? hlJoin(weak.map((p) => p.song.title + " (" + p.song.recommendation + ")")) +
        (weak.length === 1 ? " is" : " are") + " among our " + ROT_TOP + " most sung songs in the last 12 months."
      : "None of our " + ROT_TOP + " most sung songs in the last 12 months is graded Weak or Avoid."
  });

  const gone = rotSummary.gone;
  items.push({
    href: "rot-section",
    text: !gone.length
      ? "Every Excellent / Prefer and Strong song has been sung in the last year."
      : gone.length === 1
        ? "1 Excellent / Prefer or Strong song hasn’t been sung in over a year: " + gone[0].song.title + "."
        : gone.length + " Excellent / Prefer and Strong songs haven’t been sung in over a year, led by " + gone[0].song.title + "."
  });

  const cell = cgData.cells[year];
  if (cell) {
    const nNew = cell.new.length;
    const nBack = cell.back.length;
    items.push({
      href: "coming-and-going",
      text: (nNew === 1 ? "1 song was" : (nNew ? nNew : "No") + " songs were") + " new in " + yearText + ", and " +
        (nBack === 0 ? "none came" : nBack + " came") + " back after two or more years away."
    });
  }

  /* Each same-page link keeps this page's own path and query, so tapping it
     only changes the hash and the tabs open the section without a reload.
     A bare "#id" would follow the <base> tag to the site root. A page link
     such as ccli.html is left as a page link. */
  host.innerHTML = items.map((it) =>
    `<li><a href="${esc(hlItemHref(it.href))}"><span>${esc(it.text)}</span><span class="go" aria-hidden="true">›</span></a></li>`).join("");
  section.hidden = false;
}

/* Most sung writers. The writers field is free text, so names are cleaned
   here and songs.json is left alone. Words writers and translators count;
   tune and music credits do not, because the grades judge the words.
   - Split on "/", ";", ",", "+", and "and", but not inside parentheses.
   - Drop a credit whose parentheses say "tune" or "music", and any
     "arrangement" credit. A song's only credit is kept even then: there it
     names the melody the words are set to, as in
     "Dustin Kensrue (tune AULD LANG SYNE)".
   - "CityAlight (A / B / C)" counts the names inside.
   - Other parentheses ("(Sovereign Grace)", "(1787 revision)") are removed,
     as are the prefixes "tr.", "vers.", "attrib.", "after", and
     "English text associated with".
   - Unnamed sources (spirituals, traditional texts) are skipped.
   - WR_COMPOSERS lists hymn composers credited without a "tune" mark, and
     WR_TUNE_BY_SONG one credit that is the tune on one song only.
   Times sung adds up timesLogged. The score averages each graded song's
   five rubric scores, each song counted once. */
const WR_TOP = 15;
const WR_COMPOSERS = [
  "William M. Runyan", "Charles C. Converse", "William Bradbury", "Phoebe P. Knapp", "Lowell Mason",
  "Felix Mendelssohn", "Ludwig van Beethoven", "Adolphe Adam", "Thomas Hastings", "George Beverly Shea",
  "Peter P. Bilhorn", "Philip Bliss", "William J. Kirkpatrick", "Daniel B. Towner", "Adoniram J. Gordon",
  "Winfield S. Weeden", "John T. Grape", "George Frideric Handel"
];
const WR_TUNE_BY_SONG = { "here-is-love-vast-as-the-ocean": ["Robert Lowry"] };
const WR_SKIP = /spiritual|^traditional|hymn$|^rippon's selection/i;
/* The same writer credited two ways. */
const WR_SAME = { "Tom Coomes": "Tommy Coomes" };

function wrSplit(text) {
  const parts = [];
  let depth = 0;
  let cur = "";
  const s = String(text || "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "(") depth += 1;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (!depth && (ch === "/" || ch === ";" || ch === "," || ch === "+")) {
      parts.push(cur);
      cur = "";
      continue;
    }
    if (!depth && /^\s+and\s+/i.test(s.slice(i)) && /\S/.test(cur)) {
      parts.push(cur);
      cur = "";
      i += s.slice(i).match(/^\s+and\s+/i)[0].length - 1;
      continue;
    }
    cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function wrNames(song) {
  const out = [];
  const tuneHere = WR_TUNE_BY_SONG[song.id] || [];
  const parts = wrSplit(song.writers);
  const solo = parts.length === 1;
  const add = (part) => {
    const paren = (part.match(/\(([^)]*)\)/) || [])[1] || "";
    if ((!solo && /\btune\b|\bmusic\b/i.test(paren)) || /\barrangement\b/i.test(part)) return;
    let name = part.replace(/\s*\([^)]*\)/g, "").trim();
    if (/^cityalight$/i.test(name) && /\//.test(paren)) {
      wrSplit(paren).forEach(add);
      return;
    }
    name = name.replace(/^and\s+/i, "").replace(/^(?:tr\.|vers\.|attrib\.|after|English text associated with)\s+/i, "").trim();
    name = WR_SAME[name] || name;
    if (!name || WR_SKIP.test(name)) return;
    if (WR_COMPOSERS.indexOf(name) !== -1 || tuneHere.indexOf(name) !== -1) return;
    if (out.indexOf(name) === -1) out.push(name);
  };
  parts.forEach(add);
  return out;
}

function wrRow(w) {
  const scored = w.scores.length;
  const avg = scored ? w.scores.reduce((a, b) => a + b, 0) / scored : 0;
  const sub = w.songs.length + (w.songs.length === 1 ? " song" : " songs") + " · " + timesText(w.times) + " sung";
  const songs = w.songs.slice().sort((a, b) => (b.timesLogged || 0) - (a.timesLogged || 0) || a.title.localeCompare(b.title));
  const items = songs.map((s) => {
    const sc = sgSongScore(s);
    const meta = esc(timesText(s.timesLogged || 0)) + (sc === null ? "" : "<br>score " + esc(sc.toFixed(1)));
    return `<li><a href="song.html?id=${encodeURIComponent(s.id)}">
      <span class="t">${esc(s.title)}<span class="cg-tags"><span class="badge ${esc(badgeClass(s))}">${esc(statusLabel(s))}</span></span></span>
      <span class="m">${meta}</span>
    </a></li>`;
  }).join("");
  const gradedText = scored + " of " + w.songs.length + " graded";
  const label = w.name + ": " + sub + ", " + (scored ? avg.toFixed(1) + " out of 5, " : "no graded songs yet, ") + gradedText;
  return `<details class="sgrow wrrow">
    <summary aria-label="${esc(label)}">
      <span class="sg-date">${esc(w.name)}<small>${esc(sub)}</small></span>
      ${scored ? sgMeter(avg) : `<span class="meter" aria-hidden="true"></span>`}
      <span class="sg-score">${scored ? esc(avg.toFixed(1)) : `<span class="wr-none" title="No graded songs yet">–</span>`}</span>
    </summary>
    <p class="wr-graded">${esc(gradedText)}</p>
    <ul class="boxsongs cg-songs">${items}</ul>
  </details>`;
}

function initWriters() {
  const host = document.getElementById("wr-list");
  if (!host || !mixSongs.length) return;
  const by = {};
  mixSongs.forEach((song) => {
    wrNames(song).forEach((name) => {
      const w = by[name] = by[name] || { name, songs: [], times: 0, scores: [] };
      w.songs.push(song);
      w.times += Number(song.timesLogged) || 0;
      const sc = sgSongScore(song);
      if (sc !== null) w.scores.push(sc);
    });
  });
  const top = Object.keys(by).map((k) => by[k])
    .sort((a, b) => b.times - a.times || b.songs.length - a.songs.length || a.name.localeCompare(b.name))
    .slice(0, WR_TOP);
  host.innerHTML = top.map(wrRow).join("");
  showFirst(host);
  const foot = document.getElementById("wr-foot");
  if (foot) {
    foot.textContent = "Tune and music credits are left out, since the grades judge the words. Translators count, since they wrote the English we sing. " +
      "Times sung counts every day since 2018. Songs not yet graded are left out of the score.";
  }
}

function familyInfoDialog() {
  const root = document.getElementById("family-info");
  const openBtn = document.getElementById("family-info-btn");
  if (!root || !openBtn) return;
  const panel = root.querySelector(".dialog");

  function open() {
    root.hidden = false;
    document.body.classList.add("dialog-open");
    openBtn.setAttribute("aria-expanded", "true");
    if (panel) panel.focus();
  }
  function close() {
    root.hidden = true;
    document.body.classList.remove("dialog-open");
    openBtn.setAttribute("aria-expanded", "false");
    openBtn.focus();
  }

  openBtn.addEventListener("click", open);
  root.querySelectorAll("[data-close-family-info]").forEach((el) => {
    el.addEventListener("click", close);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !root.hidden) close();
  });
}

/* Tabs. Each tab has its own link (insights.html#what-we-sing). A link to an
   id inside a tab (insights.html#rot-section) opens that tab and scrolls to it.
   No hash opens Overview. The URL is rewritten from location.pathname, since
   the page's <base> tag would send a bare "#tab" to the site root.
   Tab buttons follow the ARIA tab pattern: arrow keys, Home, and End move
   between tabs and open them. */
const TAB_IDS = ["overview", "what-we-sing", "over-time", "where-songs-come-from", "age"];

function initTabs() {
  const list = document.querySelector(".ins-tabs");
  if (!list) return;
  const buttons = Array.from(list.querySelectorAll("[role=tab]"));
  const panels = Array.from(document.querySelectorAll(".ins-panel"));

  function fromHash() {
    let h = "";
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = ""; }
    if (TAB_IDS.indexOf(h) !== -1) return { tab: h, target: null };
    const el = h ? document.getElementById(h) : null;
    const panel = el && el.closest(".ins-panel");
    if (panel) return { tab: panel.id.replace(/^tab-/, ""), target: el };
    return { tab: "overview", target: null };
  }

  function show(id) {
    buttons.forEach((b) => {
      const on = b.getAttribute("data-tab") === id;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => { p.hidden = p.id !== "tab-" + id; });
  }

  /* After a tab change, if the page is scrolled past the tab row, bring the
     top of the new tab up under it. */
  function toTop(id) {
    const panel = document.getElementById("tab-" + id);
    if (!panel) return;
    const y = panel.getBoundingClientRect().top + window.scrollY - list.offsetHeight;
    if (window.scrollY > y) window.scrollTo(0, Math.max(0, y));
  }

  function choose(id) {
    show(id);
    const hash = id === "overview" ? "" : "#" + id;
    try { history.replaceState(null, "", location.pathname + location.search + hash); } catch (e) {}
    toTop(id);
  }

  buttons.forEach((b) => {
    b.addEventListener("click", () => choose(b.getAttribute("data-tab")));
  });
  list.addEventListener("keydown", (e) => {
    const i = buttons.indexOf(document.activeElement);
    if (i === -1) return;
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % buttons.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + buttons.length) % buttons.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = buttons.length - 1;
    if (next === -1) return;
    e.preventDefault();
    buttons[next].focus();
    choose(buttons[next].getAttribute("data-tab"));
  });

  function follow() {
    const want = fromHash();
    show(want.tab);
    if (want.target) want.target.scrollIntoView({ block: "start" });
    return want;
  }
  window.addEventListener("hashchange", follow);
  const first = follow();

  /* The charts draw after their data loads, which pushes a linked section
     down the page. Once they are drawn, scroll to it again, unless the
     visitor has already scrolled, tapped, or changed tabs. */
  let moved = false;
  const stop = () => { moved = true; };
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((type) => {
    window.addEventListener(type, stop, { once: true, passive: true });
  });
  const hashAtLoad = location.hash;
  return function settle() {
    if (!first.target || moved || location.hash !== hashAtLoad) return;
    first.target.scrollIntoView({ block: "start" });
  };
}

/* Printing opens every "How this is counted" note, then closes the ones it opened. */
function initPrint() {
  let opened = [];
  window.addEventListener("beforeprint", () => {
    opened = [...document.querySelectorAll("details.how:not([open])")];
    opened.forEach((d) => { d.open = true; });
  });
  window.addEventListener("afterprint", () => {
    opened.forEach((d) => { d.open = false; });
    opened = [];
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initPrint();
  const settle = initTabs();
  const loads = [init(), initGradeBoxes(), initMix()];
  initGradeSwitch();
  initRotationSwitch();
  familyInfoDialog();
  if (settle) Promise.allSettled(loads).then(settle);
});
