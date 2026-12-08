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

/* Year by year: one 100% bar per calendar year. Each song counts once in
   every year listed in its yearsSeen. A count by times sung needs per-Sunday
   setlist data, which the site does not have yet. */
const MIX_FAMILY_FOLD = {
  "Chorus medley": "Chorus",
  "Hymn / Christmas": "Hymn",
  "Shane & Shane / Worship Initiative": "Modern hymn"
};
const MIX_FAMILIES = ["Modern", "Hymn", "Sovereign Grace", "Chorus", "Modern hymn", "Vineyard", "CityAlight", "Getty"];
const MIX_NOT_GRADED = "Not graded yet";
let mixSongs = [];
let mixMode = "grade";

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
  mixSongs.forEach((song) => {
    const key = mixKey(song, mixMode);
    (String(song.yearsSeen || "").match(/\d{4}/g) || []).forEach((y) => {
      years[y] = years[y] || {};
      years[y][key] = (years[y][key] || 0) + 1;
    });
  });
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
        <span class="mix-year">${esc(label)}<small>${total} songs</small></span>
        <span class="mix-bar" aria-hidden="true">${segs}</span>
      </summary>
      <table class="mix-table">
        <thead><tr><th scope="col">${esc(label)}</th><th scope="col">Share</th><th scope="col">Songs</th></tr></thead>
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
  document.querySelectorAll(".mix-switch button").forEach((btn) => {
    btn.addEventListener("click", () => {
      mixMode = btn.getAttribute("data-mix");
      document.querySelectorAll(".mix-switch button").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      drawMix();
    });
  });
  drawMix();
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
  initMix();
  familyInfoDialog();
});
