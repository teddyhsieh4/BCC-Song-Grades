// How CCLI Works page (ccli.html). Two parts are drawn from the data so they stay current:
//  - "Where BCC's reports point": share of song uses by publisher or administrator
//    (the copyrightAdmin field in songs.json), last 12 months or all time.
//  - "Old hymns at BCC": songs with words written before the current US public-domain cutoff
//    and their share of uses.
// Everything is built with createElement and textContent, so no song text is ever parsed as HTML.
(function () {
  "use strict";

  var CUTOFF = new Date().getFullYear() - 95; // US 95-year term: in 2026 this is 1931; on Jan 1, 2027 it rolls to 1932
  var OTHER_SHARE = 0.03; // publishers under 3% of credits fold into Other
  var PUBLIC_DOMAIN = "Public domain";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  // The first four-digit year in the free-text `year` field, e.g. "1225 / 1919" -> 1225, "c. 1743" -> 1743.
  function firstYear(value) {
    var m = String(value == null ? "" : value).match(/\d{4}/);
    return m ? parseInt(m[0], 10) : null;
  }

  function pct(part, whole) {
    if (!whole || !part) return "0%";
    var p = (part / whole) * 100;
    return p < 1 ? "<1%" : Math.round(p) + "%";
  }

  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  function fmtDate(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return String(iso || "");
    return MONTHS[parseInt(p[1], 10) - 1] + " " + parseInt(p[2], 10) + ", " + p[0];
  }

  // One year before asOf (YYYY-MM-DD). A leap day steps back to 28 Feb.
  function yearBefore(asOf) {
    var m = String(asOf).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "";
    var back = new Date(Date.UTC(Number(m[1]) - 1, Number(m[2]) - 1, Number(m[3])));
    if (back.getUTCMonth() !== Number(m[2]) - 1) back.setUTCDate(0);
    return back.toISOString().slice(0, 10);
  }

  function admins(song) {
    var a = song.copyrightAdmin;
    if (a == null) return [];
    return (Array.isArray(a) ? a : [a]).map(function (x) { return String(x).trim(); }).filter(Boolean);
  }

  /* ---------- Old hymns ---------- */

  function drawOldHymns(songs, services, asOf) {
    var host = $("old-hymns-text");
    if (!host) return;
    var year = asOf.slice(0, 4);
    var old = {};
    var oldCount = 0;
    var pdCount = 0;
    var modernCount = 0;
    songs.forEach(function (s) {
      var y = firstYear(s.year);
      if (y !== null && y < CUTOFF) {
        old[s.id] = true;
        oldCount++;
        var names = admins(s);
        if (names.length === 1 && names[0] === PUBLIC_DOMAIN) pdCount++;
        else if (names.some(function (n) { return n !== PUBLIC_DOMAIN; })) modernCount++;
      }
    });
    var all = 0, allOld = 0, yr = 0, yrOld = 0;
    services.forEach(function (day) {
      var inYear = String(day.date || "").slice(0, 4) === year;
      (day.songs || []).forEach(function (id) {
        all++;
        if (old[id]) allOld++;
        if (inYear) { yr++; if (old[id]) yrOld++; }
      });
    });
    var unknownCount = oldCount - pdCount - modernCount;
    var hymnBits = [];
    hymnBits.push(pdCount + (pdCount === 1 ? " is" : " are") + " listed as public domain on SongSelect");
    hymnBits.push(modernCount + (modernCount === 1 ? " carries" : " carry") + " a modern arrangement or publisher credit");
    if (unknownCount === 1) hymnBits.push("1 has not been looked up yet");
    else if (unknownCount > 1) hymnBits.push(unknownCount + " have not been looked up yet");
    var hymnNote = hymnBits.length === 1
      ? hymnBits[0]
      : hymnBits.slice(0, -1).join(", ") + ", and " + hymnBits[hymnBits.length - 1];
    host.textContent =
      oldCount + " of the " + songs.length + " songs in the catalog have words written before " + CUTOFF +
      " (" + hymnNote + "). " +
      "In " + year + " so far they were " + fmt(yrOld) + " of " + fmt(yr) + " song uses (" + pct(yrOld, yr) + "), " +
      "and " + fmt(allOld) + " of " + fmt(all) + " since 2018 (" + pct(allOld, all) + "). " +
      "Each song counts once per service day, through the setlist update of " + fmtDate(asOf) + ".";
  }

  /* ---------- Publisher chart ---------- */

  // Credits per publisher for the given service days. Returns rows sorted largest first,
  // with Public domain, Other, No CCLI number and Not looked up yet kept at the bottom.
  function tally(byId, days) {
    var credit = {};
    var songsBy = {};
    var songCounts = {};
    var total = 0;
    var missing = 0, missingSongs = {};
    var noNumber = 0, noNumberSongs = {};
    days.forEach(function (day) {
      (day.songs || []).forEach(function (id) {
        var s = byId[id];
        if (!s) return;
        total++;
        songCounts[id] = (songCounts[id] || 0) + 1;
        var list = admins(s);
        if (!list.length) {
          if (s.ccli) { missing++; missingSongs[id] = true; }
          else { noNumber++; noNumberSongs[id] = true; }
          return;
        }
        var share = 1 / list.length;
        list.forEach(function (name) {
          credit[name] = (credit[name] || 0) + share;
          (songsBy[name] = songsBy[name] || {})[id] = true;
        });
      });
    });
    var named = [];
    var other = 0, otherNames = 0, otherSongs = {};
    var pd = null;
    Object.keys(credit).forEach(function (name) {
      var row = { name: name, count: credit[name], songs: songsBy[name] };
      if (name === PUBLIC_DOMAIN) pd = row;
      else if (credit[name] / (total || 1) < OTHER_SHARE) {
        other += credit[name];
        otherNames++;
        Object.keys(songsBy[name]).forEach(function (id) { otherSongs[id] = true; });
      } else named.push(row);
    });
    named.sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    var rows = named.slice();
    if (other > 0) rows.push({ name: "Other (" + otherNames + " publishers)", count: other, songs: otherSongs, tail: true });
    if (pd) { pd.tail = true; rows.push(pd); }
    if (noNumber > 0) rows.push({ name: "No CCLI number", count: noNumber, songs: noNumberSongs, tail: true });
    if (missing > 0) rows.push({ name: "Not looked up yet", count: missing, songs: missingSongs, tail: true });
    return { rows: rows, total: total, missing: missing, songCounts: songCounts };
  }

  function drawChart(host, result) {
    host.textContent = "";
    var max = result.rows.reduce(function (m, r) { return Math.max(m, r.count); }, 0) || 1;
    result.rows.forEach(function (r) {
      var line = el("div", "barline");
      line.appendChild(el("div", "label", r.name));
      var meter = el("div", "meter");
      var bar = el("i", r.tail ? "pub-tail" : "");
      bar.style.width = ((r.count / max) * 100).toFixed(1) + "%";
      meter.appendChild(bar);
      line.appendChild(meter);
      var c = el("div", "c", fmt(Math.round(r.count)) + " ");
      c.appendChild(el("span", "pct", pct(r.count, result.total)));
      line.appendChild(c);
      host.appendChild(line);
    });
    if (!result.rows.length) host.appendChild(el("p", "empty", "No song uses in this period."));
  }

  function drawSongLists(host, result, byId) {
    host.textContent = "";
    result.rows.forEach(function (r) {
      host.appendChild(el("h3", "sg-head", r.name));
      var ul = el("ul", "pub-list");
      Object.keys(r.songs)
        .map(function (id) { return byId[id]; })
        .filter(Boolean)
        .sort(function (a, b) {
          var counts = result.songCounts || {};
          return (counts[b.id] || 0) - (counts[a.id] || 0) || a.title.localeCompare(b.title);
        })
        .forEach(function (s) {
          var li = el("li");
          var a = el("a", "", s.title);
          a.href = "song.html?id=" + encodeURIComponent(s.id);
          li.appendChild(a);
          var names = admins(s);
          if (names.length > 1) li.appendChild(el("span", "pub-also", " (shared: " + names.join(", ") + ")"));
          ul.appendChild(li);
        });
      host.appendChild(ul);
    });
  }

  function initSwitch(onChange) {
    var buttons = document.querySelectorAll(".mix-switch button[data-pub]");
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-pub");
        Array.prototype.forEach.call(buttons, function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        ["year", "all"].forEach(function (m) {
          var chart = $("pub-" + m);
          if (chart) chart.hidden = m !== mode;
        });
        if (onChange) onChange(mode);
      });
    });
  }

  function drawPublishers(songs, services, asOf) {
    var section = $("pub-section");
    if (!section) return;
    var byId = {};
    songs.forEach(function (s) { byId[s.id] = s; });
    var cutoff = yearBefore(asOf);
    var yearDays = services.filter(function (d) { return cutoff && d.date > cutoff; });
    var allRes = tally(byId, services);
    var yearRes = tally(byId, yearDays);
    drawChart($("pub-year"), yearRes);
    drawChart($("pub-all"), allRes);
    drawSongLists($("pub-songs"), yearRes, byId);
    initSwitch(function (mode) {
      drawSongLists($("pub-songs"), mode === "all" ? allRes : yearRes, byId);
    });
    var foot = $("pub-foot");
    if (foot) {
      var filled = songs.filter(function (s) { return admins(s).length; }).length;
      foot.textContent =
        "Last 12 months runs back one year from the setlist update of " + fmtDate(asOf) + ". " +
        filled + " of " + songs.length + " catalog songs have a publisher on file." +
        (allRes.missing ? " Songs not looked up yet are shown in their own bar." : "");
    }
  }

  function run() {
    if (!$("old-hymns-text") && !$("pub-section")) return;
    Promise.all([
      fetch("songs.json").then(function (r) { if (!r.ok) throw new Error("songs"); return r.json(); }),
      fetch("data/setlists.json").then(function (r) { if (!r.ok) throw new Error("setlists"); return r.json(); })
    ]).then(function (res) {
      var songs = Array.isArray(res[0]) ? res[0] : [];
      var data = res[1] || {};
      var asOf = String(data.asOf || "");
      var services = (data.services || []).filter(function (d) { return !asOf || d.date <= asOf; });
      drawOldHymns(songs, services, asOf);
      drawPublishers(songs, services, asOf);
    }).catch(function () {
      ["old-hymns", "pub-section"].forEach(function (id) {
        var box = $(id);
        if (box) box.hidden = true;
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
