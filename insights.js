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
  bars(d.families, "family-bars", {
    unit: "song",
    hrefFor: (r) => catalogQuery({ family: r.name })
  });
  bars(d.eras, "era-bars", {
    unit: "song",
    hrefFor: (r) => catalogQuery({ era: r.name })
  });
  const top = document.getElementById("top-list");
  if (top) {
    top.innerHTML = d.mostLogged.map((s, i) => `
      <a class="row" href="song.html?id=${encodeURIComponent(s.id)}">
        <span class="n">${i + 1}</span>
        <div>
          <h2>${esc(s.title)}</h2>
          <p class="meta">${esc(s.writers)}</p>
        </div>
        <div class="badges">
          <span class="badge">${s.timesLogged} times</span>
          <span class="badge ${badgeClass(s)}">${esc(statusLabel(s))}</span>
        </div>
      </a>
    `).join("");
  }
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
      ? "Each bar is one year of setlists. A song counts once for each day we sang it, so the songs we sing most weigh most. Tap a year for exact numbers."
      : "Each bar is one year of setlists. Every song we sang that year counts once, however often we sang it. Tap a year for exact numbers.";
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
    if (sres.ok) mixServices = (await sres.json()).services || null;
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
  initCats();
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
  if (!t.graded) {
    host.innerHTML = "";
    if (lowest) lowest.textContent = "";
    if (foot) {
      foot.textContent = t.total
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

document.addEventListener("DOMContentLoaded", () => {
  init();
  initGradeBoxes();
  initMix();
  familyInfoDialog();
});
