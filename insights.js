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

/* Workhorses and hidden gems: one dot per graded song.
   Each grade gets its own lane, best at top. Times sung runs left to right.
   Dots that would overlap stack up and down inside the lane. */
const SWARM = { dot: 12, gap: 1, pad: 8 };
let swarmSongs = [];
let swarmWidth = 0;

function lastYear(song) {
  const years = String(song.yearsSeen || "").match(/\d{4}/g);
  return years ? years[years.length - 1] : "";
}

function timesText(n) {
  return n + (n === 1 ? " time" : " times");
}

/* The quarter lines come from the graded songs themselves,
   so they move as more songs are graded. */
function quarterCuts(songs) {
  const t = songs.map((s) => s.timesLogged || 0).sort((a, b) => a - b);
  if (!t.length) return { low: 0, high: 0 };
  const at = (q) => t[Math.min(t.length - 1, Math.floor(q * t.length))];
  return { low: at(0.25), high: at(0.75) };
}

function swarmLane(songs, xOf) {
  const d = SWARM.dot + SWARM.gap;
  const placed = [];
  const sorted = songs.slice().sort((a, b) => (a.timesLogged || 0) - (b.timesLogged || 0) || a.title.localeCompare(b.title));
  sorted.forEach((song) => {
    const x = xOf(song.timesLogged || 0);
    for (let k = 0; ; k++) {
      const y = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * d * 0.88;
      const clash = placed.some((p) => {
        const dx = p.x - x;
        const dy = p.y - y;
        return dx * dx + dy * dy < d * d;
      });
      if (!clash) {
        placed.push({ song, x, y });
        break;
      }
    }
  });
  const reach = placed.reduce((m, p) => Math.max(m, Math.abs(p.y)), 0);
  return { placed, height: Math.ceil(reach * 2 + SWARM.dot + SWARM.pad * 2) };
}

function drawSwarm() {
  const host = document.getElementById("swarm");
  if (!host || !swarmSongs.length) return;
  const width = host.clientWidth;
  if (!width || width === swarmWidth) return;
  swarmWidth = width;
  const labels = BCC_GRADES.OVERALL_LABELS;
  const meta = BCC_GRADES.LABEL_META;
  const cuts = quarterCuts(swarmSongs);
  const maxT = Math.max(...swarmSongs.map((s) => s.timesLogged || 0), 1);
  const step = maxT > 30 ? 10 : 5;
  const top = Math.ceil(maxT / step) * step;
  const left = SWARM.dot / 2 + 2;
  const span = width - SWARM.dot - 4;
  const xOf = (n) => left + (n / top) * span;
  const pctOf = (n) => ((xOf(n) / width) * 100).toFixed(2) + "%";

  const lanes = labels.map((label) => {
    const songs = swarmSongs.filter((s) => s.recommendation === label);
    const cls = (meta[label] && meta[label].cls) || "";
    const lane = swarmLane(songs, xOf);
    let shade = "";
    if (label === "Weak" || label === "Avoid") {
      shade = `<div class="swarm-shade" style="left:${pctOf(cuts.high)};right:0"></div>`;
    } else if (label === "Excellent / Prefer" || label === "Strong") {
      shade = `<div class="swarm-shade" style="left:0;width:${pctOf(cuts.low)}"></div>`;
    }
    const mid = lane.height / 2;
    const dots = lane.placed.map((p) => {
      const s = p.song;
      const tip = `${s.title} · ${timesText(s.timesLogged || 0)} · ${label}`;
      return `<a class="swarm-dot ${esc(cls)}" href="song.html?id=${encodeURIComponent(s.id)}"
        style="left:${(p.x - SWARM.dot / 2).toFixed(1)}px;top:${(mid + p.y - SWARM.dot / 2).toFixed(1)}px"
        aria-label="${esc(tip)}" data-tip="${esc(tip)}"></a>`;
    }).join("");
    return `<div class="swarm-lane">
      <div class="swarm-label"><span class="badge ${esc(cls)}">${esc(label)}</span> <span class="swarm-n">${songs.length} ${songs.length === 1 ? "song" : "songs"}</span></div>
      <div class="swarm-strip" style="height:${lane.height}px">${shade}${dots}</div>
    </div>`;
  }).join("");

  const ticks = [];
  for (let n = 0; n <= top; n += step) {
    ticks.push(`<span style="left:${pctOf(n)}">${n}</span>`);
  }
  host.innerHTML = `${lanes}
    <div class="swarm-axis" aria-hidden="true">${ticks.join("")}</div>
    <div class="swarm-axis-title" aria-hidden="true">Times sung since 2018 →</div>`;

  const readout = document.getElementById("swarm-readout");
  const show = (e) => {
    const dot = e.target.closest && e.target.closest(".swarm-dot");
    if (dot && readout) readout.textContent = dot.getAttribute("data-tip");
  };
  host.onmouseover = show;
  host.onfocusin = show;
}

function swarmList(hostId, songs) {
  const host = document.getElementById(hostId);
  if (!host) return;
  if (!songs.length) {
    host.innerHTML = `<p class="row meta">None right now.</p>`;
    return;
  }
  host.innerHTML = songs.map((s) => {
    const last = lastYear(s);
    return `<a class="row" href="song.html?id=${encodeURIComponent(s.id)}">
      <h2>${esc(s.title)}</h2>
      <span class="badge ${esc(badgeClass(s))}">${esc(statusLabel(s))}</span>
      <p class="meta">${esc(timesText(s.timesLogged || 0))}${last ? " · last sung " + esc(last) : ""}</p>
    </a>`;
  }).join("");
}

async function initSwarm() {
  const host = document.getElementById("swarm");
  if (!host) return;
  const res = await fetch("songs.json");
  const all = await res.json();
  swarmSongs = all.filter((s) => s.status === "graded" && BCC_GRADES.isAllowedLabel(s.recommendation));
  const cuts = quarterCuts(swarmSongs);
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

  const retire = swarmSongs
    .filter((s) => (s.recommendation === "Weak" || s.recommendation === "Avoid") && (s.timesLogged || 0) >= cuts.high)
    .sort((a, b) => b.timesLogged - a.timesLogged || a.title.localeCompare(b.title));
  const gems = swarmSongs
    .filter((s) => (s.recommendation === "Excellent / Prefer" || s.recommendation === "Strong") && (s.timesLogged || 0) <= cuts.low)
    .sort((a, b) => a.timesLogged - b.timesLogged || a.title.localeCompare(b.title));

  set("retire-note", `Sung ${cuts.high} or more times, which puts them in the top quarter of graded songs. Candidates to sing less or retire.`);
  set("gems-note", `Sung ${cuts.low} or fewer times, the bottom quarter of graded songs. Some are new to us. Candidates to bring back or teach.`);
  swarmList("retire-list", retire);
  swarmList("gems-list", gems);

  drawSwarm();
  let timer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(drawSwarm, 150);
  });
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
  initSwarm();
  familyInfoDialog();
});
