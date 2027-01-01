/* Potential Songs (Tentative) page.
   Reads data/potential-songs.json only. Nothing here feeds the catalog, Insights,
   Musical Range, or setlists. Without ?id= it lists the songs. With ?id= it shows
   the tentative report for one new song. */
(function () {
  const G = typeof BCC_GRADES !== "undefined" ? BCC_GRADES : {};
  const esc = G.esc || function (s) { return String(s == null ? "" : s); };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function inlineMd(text) {
    let s = esc(text);
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^\*\n]+)\*/g, "$1<em>$2</em>");
    return s;
  }

  function cells(line) {
    return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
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
        const n = Math.min(h[1].length + 1, 6);
        out.push("<h" + n + ">" + inlineMd(h[2]) + "</h" + n + ">");
        i += 1;
        continue;
      }
      if (/^\|/.test(line) && i + 1 < lines.length && /^\|\s*-/.test(lines[i + 1])) {
        const head = cells(line);
        i += 2;
        const rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(cells(lines[i])); i += 1; }
        out.push("<table><thead><tr>" + head.map((c) => "<th>" + inlineMd(c) + "</th>").join("") + "</tr></thead><tbody>" +
          rows.map((r) => "<tr>" + r.map((c) => "<td>" + inlineMd(c) + "</td>").join("") + "</tr>").join("") +
          "</tbody></table>");
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) { items.push("<li>" + inlineMd(lines[i].replace(/^[-*]\s+/, "")) + "</li>"); i += 1; }
        out.push("<ul>" + items.join("") + "</ul>");
        continue;
      }
      if (/^\*\*[^*]+\*\*:/.test(line)) {
        const items = [];
        while (i < lines.length && /^\*\*[^*]+\*\*:/.test(lines[i])) { items.push("<p>" + inlineMd(lines[i]) + "</p>"); i += 1; }
        out.push(items.join("\n"));
        continue;
      }
      const para = [line];
      i += 1;
      while (i < lines.length && lines[i].trim() !== "" && !/^#{1,4}\s/.test(lines[i]) && !/^---+$/.test(lines[i].trim()) && !/^\|/.test(lines[i]) && !/^[-*]\s+/.test(lines[i])) {
        para.push(lines[i]);
        i += 1;
      }
      out.push("<p>" + inlineMd(para.join(" ")) + "</p>");
    }
    return out.join("\n");
  }

  function badgeClass(label) {
    return (G.LABEL_META && G.LABEL_META[label] && G.LABEL_META[label].cls) || "wait";
  }

  function scoreText(s) {
    if (!s.scores || !G.DIMENSIONS) return "";
    return G.DIMENSIONS.filter((d) => Number.isInteger(s.scores[d.key])).map((d) =>
      '<span title="' + esc(d.label) + '"><i class="full">' + esc(d.short || d.label) + '</i> <b>' + s.scores[d.key] + "</b></span>").join("");
  }

  function scoreLine(scores) {
    if (!scores) return "";
    const k = ["theologicalAccuracy", "christExalting", "objectivity", "godsCharacter", "congregationalUsefulness"];
    return k.map((key) => scores[key]).join(" / ");
  }

  function row(s, n) {
    const isNew = s.kind === "new";
    const href = isNew ? "potential-songs.html?id=" + encodeURIComponent(s.id) : "song.html?id=" + encodeURIComponent(s.catalogId);
    const listed = s.listedArtist ? "Listed as \u201c" + esc(s.listedTitle) + "\u201d (" + esc(s.listedArtist) + ")" : "Listed as \u201c" + esc(s.listedTitle) + "\u201d";
    const meta = [isNew ? "Tentative grade" : "Already sung, catalog grade", esc(s.writers), s.year ? esc(s.year) : "", s.ccli ? "CCLI " + esc(s.ccli) : ""].filter(Boolean).join(" \u00b7 ");
    return '<a class="row" href="' + href + '">' +
      "<h2>" + esc(s.title) + "</h2>" +
      '<span class="badge ' + badgeClass(s.recommendation) + '">' + esc(s.recommendation) + "</span>" +
      '<p class="meta">' + meta + (meta ? " \u00b7 " : "") + listed + "</p>" +
      '<p class="row-scores" aria-label="Scores out of 5">' + scoreText(s) + "</p>" +
      (s.note ? '<p class="meta">' + esc(s.note) + "</p>" : "") +
      "</a>";
  }

  function renderList(data) {
    const all = data.songs || [];
    const fresh = all.filter((s) => s.kind === "new");
    const known = all.filter((s) => s.kind === "existing");
    return '<p class="kicker">Berean Community Church</p>' +
      "<h1>Potential Songs <em>(Tentative)</em></h1>" +
      '<p class="lede">Songs on the worship team\u2019s Potential Songs list, graded ahead of time with the same rubric as the catalog.</p>' +
      '<hr class="ornament">' +
      '<div class="note"><strong>Every grade on this page is tentative.</strong> These grades are drafts for review and have not been approved. ' +
      "The songs are kept out of the catalog, so they have no usage counts and do not appear in any chart, label total, Insights figure, Musical Range figure, or setlist. " +
      "A song moves into the main catalog after it is first sung.</div>" +
      "<h2>New songs, pre-graded (" + fresh.length + ")</h2>" +
      "<p>Scores are listed as Theological Accuracy / Christ-Exalting / Objectivity / God\u2019s Character / Congregational Usefulness. Open a song to read its full tentative report.</p>" +
      '<div class="list catalog potential-list">' + fresh.map(row).join("") + "</div>" +
      "<h2>Already in the catalog (" + known.length + ")</h2>" +
      "<p>These songs from the list have already been sung and graded. They are shown here with their catalog grade, and nothing about them has changed.</p>" +
      '<div class="list catalog potential-list">' + known.map(row).join("") + "</div>";
  }

  function scoreBars(s) {
    if (!s.scores || !G.DIMENSIONS) return "";
    const max = G.SCORE_MAX || 5;
    const rows = G.DIMENSIONS.filter((d) => Number.isInteger(s.scores[d.key])).map((d) => {
      const v = s.scores[d.key];
      return '<div class="scoreline"><span class="label">' + esc(d.label) + '</span>' +
        '<span class="meter"><i style="width:' + (v / max) * 100 + '%"></i></span>' +
        '<span class="c">' + v + " / " + max + "</span></div>";
    });
    return rows.length ? '<div class="scorebars" aria-label="Scores">' + rows.join("") + "</div>" : "";
  }

  async function renderReport(data, id) {
    const host = $("#potential");
    const s = (data.songs || []).find((x) => x.kind === "new" && x.id === id);
    if (!s) {
      host.innerHTML = '<p class="empty">That song is not on the Potential Songs list. <a href="potential-songs.html">Back to Potential Songs</a>.</p>';
      return;
    }
    document.title = s.title + " (Tentative) \u00b7 BCC Song Grades";
    let md = null;
    try {
      const res = await fetch(s.report);
      if (res.ok) md = await res.text();
    } catch (err) { md = null; }
    const action = (G.LABEL_META && G.LABEL_META[s.recommendation] && G.LABEL_META[s.recommendation].action) || "";
    host.innerHTML = '<p class="crumb"><a href="potential-songs.html">\u2190 Potential Songs (Tentative)</a></p>' +
      '<p class="kicker">' + esc(s.family || "Song") + "</p>" +
      "<h1>" + esc(s.title) + "</h1>" +
      '<p class="lede">' + esc(s.writers) + "</p>" +
      '<p class="grade-line"><span class="badge ' + badgeClass(s.recommendation) + '">' + esc(s.recommendation) + '</span><span class="badge wait">Tentative</span><span class="grade-action">' + esc(action) + "</span></p>" +
      '<div class="note"><strong>Tentative grade.</strong> This song has not been sung at BCC and is not in the catalog. The grade is a draft for review (' + esc(scoreLine(s.scores)) + ").</div>" +
      scoreBars(s) +
      (md ? '<div id="report-body">' + renderMarkdown(md) + "</div>" : '<p class="no-grade">The report could not be loaded.</p>') +
      '<div class="note">This page does not reprint the full lyric. Grade reports quote short lines for analysis only.</div>' +
      '<p class="back-link"><a href="potential-songs.html">Back to Potential Songs</a></p>';
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const host = $("#potential");
    if (!host) return;
    try {
      const res = await fetch("data/potential-songs.json");
      if (!res.ok) throw new Error("Could not load the Potential Songs list.");
      const data = await res.json();
      const id = new URLSearchParams(location.search).get("id");
      if (id) await renderReport(data, id);
      else host.innerHTML = renderList(data);
    } catch (err) {
      host.innerHTML = '<p class="empty">' + esc(err.message) + "</p>";
    }
  });
})();
