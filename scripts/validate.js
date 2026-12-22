#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const grades = require("../lib/grades.js");
const { computeInsights } = require("./build-insights.js");

const file = process.argv[2] || "songs.json";
const abs = path.resolve(process.cwd(), file);

if (!fs.existsSync(abs)) {
  console.error("Missing file:", file);
  process.exit(1);
}

const raw = fs.readFileSync(abs, "utf8");
const size = Buffer.byteLength(raw, "utf8");
const PLACEHOLDER_RE = /PLACEHOLDER|FULL_SONGS_CONTENT_HERE|\$\(cat\s/;

// Reject placeholder or truncated live catalog. Sample catalogs are small by design.
const isLive = file === "songs.json" || file.endsWith("/songs.json") && !file.includes("sample");
if (PLACEHOLDER_RE.test(raw) || (isLive && size < 100000)) {
  console.error(file, "looks truncated or contains a placeholder string (size:", size, "bytes).");
  process.exit(1);
}

let songs;
try {
  songs = JSON.parse(raw);
} catch (err) {
  console.error("Invalid JSON in", file, err.message);
  process.exit(1);
}

if (!Array.isArray(songs)) {
  console.error(file, "must be an array of song objects.");
  process.exit(1);
}

if (isLive && songs.length < 180) {
  console.error(file, "has too few songs (", songs.length, "). Expected at least 180.");
  process.exit(1);
}

const errors = [];
const ids = new Map();
const cclis = new Map();

function fail(i, id, msg) {
  errors.push((id || "#" + i) + ": " + msg);
}

songs.forEach((s, i) => {
  const id = s && s.id;
  if (!id || typeof id !== "string") {
    fail(i, null, "missing id");
    return;
  }
  if (ids.has(id)) fail(i, id, "duplicate id (also " + ids.get(id) + ")");
  else ids.set(id, i);

  if (!s.title || !String(s.title).trim()) fail(i, id, "missing title");

  if (s.ccli) {
    const c = String(s.ccli).trim();
    if (cclis.has(c)) fail(i, id, "duplicate CCLI " + c + " (also " + cclis.get(c) + ")");
    else cclis.set(c, id);
  }

  if (s.copyrightAdmin != null) {
    const admins = Array.isArray(s.copyrightAdmin) ? s.copyrightAdmin : [s.copyrightAdmin];
    if (!admins.length || admins.some((a) => typeof a !== "string" || !a.trim())) {
      fail(i, id, "copyrightAdmin must be a non-empty string or a list of non-empty strings");
    }
  }

  if (s.status && grades.GRADE_STATUS.indexOf(s.status) === -1) {
    fail(i, id, "status must be not-graded or graded");
  }

  if (s.repertoireStatus && grades.REPERTOIRE_STATUS.indexOf(s.repertoireStatus) === -1) {
    fail(i, id, "repertoireStatus must be active, retired, or not-in-repertoire");
  }

  if (s.recommendation != null && s.recommendation !== "") {
    if (!grades.isAllowedLabel(s.recommendation)) {
      fail(i, id, "recommendation is not one of the five official labels");
    }
  }

  if (grades.ERAS.indexOf(s.era) === -1) {
    fail(
      i, id,
      "era " + JSON.stringify(s.era) + " is not on the official list (" + grades.ERAS.join(", ") +
      "). Use one of those values. Ask Teddy before adding a new era to ERAS in lib/grades.js (the one place the list lives)."
    );
  }

  if (!grades.wordsYear(s)) {
    fail(
      i, id,
      "year " + JSON.stringify(s.year) + " has no year the song-age charts can read. Put the year the words were written first, " +
      "or add the song to WORDS_YEAR_BY_SONG in lib/grades.js."
    );
  }

  const scores = s.scores || {};
  grades.DIMENSIONS.forEach((dim) => {
    if (scores[dim.key] != null && !grades.isScore(scores[dim.key])) {
      fail(i, id, dim.key + " must be a whole number 1–5");
    }
  });

  if (s.status === "graded") {
    if (!s.recommendation || !grades.isAllowedLabel(s.recommendation)) {
      fail(i, id, "graded song needs an official overall label");
    }
    grades.DIMENSIONS.forEach((dim) => {
      if (!grades.isScore(scores[dim.key])) {
        fail(i, id, "graded song missing score " + dim.key);
      }
    });
  }
});

if (isLive) {
  const dir = path.dirname(abs);

  const insightsPath = path.join(dir, "insights.json");
  if (!fs.existsSync(insightsPath)) {
    errors.push("insights.json: missing file. Run: node scripts/build-insights.js");
  } else {
    const insightsRaw = fs.readFileSync(insightsPath, "utf8");
    if (PLACEHOLDER_RE.test(insightsRaw)) {
      errors.push("insights.json: contains a placeholder string. Run: node scripts/build-insights.js");
    } else {
      try {
        const insights = JSON.parse(insightsRaw);
        const expected = computeInsights(songs);
        const drifted = Object.keys(expected).filter(
          (k) => k !== "asOf" && JSON.stringify(insights[k]) !== JSON.stringify(expected[k])
        );
        if (drifted.length) {
          errors.push("insights.json: out of sync with songs.json (" + drifted.join(", ") + "). Run: node scripts/build-insights.js");
        }
      } catch (err) {
        errors.push("insights.json: invalid JSON (" + err.message + "). Run: node scripts/build-insights.js");
      }
    }
  }

  const historyPath = path.join(dir, "data", "grade-history.json");
  if (!fs.existsSync(historyPath)) {
    errors.push("data/grade-history.json: missing file");
  } else {
    const historyRaw = fs.readFileSync(historyPath, "utf8");
    if (PLACEHOLDER_RE.test(historyRaw)) {
      errors.push("data/grade-history.json: contains a placeholder string; restore from git and re-apply entries");
    } else {
      let history;
      try {
        history = JSON.parse(historyRaw);
      } catch (err) {
        errors.push("data/grade-history.json: invalid JSON (" + err.message + ")");
      }
      if (history !== undefined && !Array.isArray(history)) {
        errors.push("data/grade-history.json: must be a JSON array");
      } else if (Array.isArray(history)) {
        const songById = new Map();
        songs.forEach((s) => {
          if (s && typeof s.id === "string") songById.set(s.id, s);
        });
        const latestById = new Map();
        history.forEach((entry, idx) => {
          const tag = "data/grade-history.json[" + idx + "]";
          if (!entry || typeof entry.id !== "string" || !songById.has(entry.id)) {
            errors.push(tag + ": unknown song id " + JSON.stringify(entry && entry.id));
            return;
          }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date || "")) {
            errors.push(tag + " (" + entry.id + "): date must be YYYY-MM-DD");
          }
          if (!grades.isAllowedLabel(entry.recommendation)) {
            errors.push(tag + " (" + entry.id + "): recommendation is not one of the five official labels");
          }
          const sc = entry.scores || {};
          grades.DIMENSIONS.forEach((dim) => {
            if (!grades.isScore(sc[dim.key])) {
              errors.push(tag + " (" + entry.id + "): missing or invalid score " + dim.key);
            }
          });
          latestById.set(entry.id, entry);
        });
        songs.forEach((s) => {
          if (!s || s.status !== "graded") return;
          const latest = latestById.get(s.id);
          if (!latest) return;
          if (latest.recommendation !== s.recommendation) {
            errors.push(
              "data/grade-history.json (" + s.id + "): latest recommendation is " +
              JSON.stringify(latest.recommendation) + " but songs.json has " + JSON.stringify(s.recommendation) +
              ". Append a grade-history entry matching songs.json."
            );
          }
          grades.DIMENSIONS.forEach((dim) => {
            const catalogScore = s.scores && s.scores[dim.key];
            if (latest.scores && latest.scores[dim.key] !== catalogScore) {
              errors.push(
                "data/grade-history.json (" + s.id + "): latest " + dim.key + " is " +
                latest.scores[dim.key] + " but songs.json has " + catalogScore +
                ". Append a grade-history entry matching songs.json."
              );
            }
          });
        });
      }
    }
  }
}

// Setlist history (data/setlists.json): one record per service day, read from the
// church setlist sheet. Each song counts once per day, so a song's records must add
// up to its timesLogged, and the years must match yearsSeen.
if (isLive) {
  const setlistPath = path.join(path.dirname(abs), "data", "setlists.json");
  if (!fs.existsSync(setlistPath)) {
    errors.push("data/setlists.json: missing file");
  } else {
    let setlists = null;
    try {
      setlists = JSON.parse(fs.readFileSync(setlistPath, "utf8"));
    } catch (err) {
      errors.push("data/setlists.json: invalid JSON (" + err.message + ")");
    }
    if (setlists) {
      const OCCASIONS = ["christmas", "good-friday", "easter", "pp", "retreat", "new-year"];
      const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
      const asOf = setlists.asOf;
      if (!DATE_RE.test(asOf || "")) errors.push("data/setlists.json: asOf must be YYYY-MM-DD");
      const services = Array.isArray(setlists.services) ? setlists.services : [];
      if (!Array.isArray(setlists.services)) errors.push("data/setlists.json: services must be an array");
      const known = new Set(songs.map((s) => s && s.id));
      const uses = new Map();
      let prev = "";
      services.forEach((svc, idx) => {
        const tag = "data/setlists.json services[" + idx + "]";
        const date = svc && svc.date;
        if (!DATE_RE.test(date || "")) {
          errors.push(tag + ": date must be YYYY-MM-DD");
          return;
        }
        if (date <= prev) errors.push(tag + " (" + date + "): dates must be in order with no repeats");
        prev = date;
        if (asOf && date > asOf) errors.push(tag + " (" + date + "): dated after asOf " + asOf + "; planned sets stay out until they happen");
        if (svc.occasion != null && OCCASIONS.indexOf(svc.occasion) === -1) {
          errors.push(tag + " (" + date + "): occasion must be one of " + OCCASIONS.join(", "));
        }
        if (!Array.isArray(svc.songs) || !svc.songs.length) {
          errors.push(tag + " (" + date + "): songs must be a non-empty list of song ids");
          return;
        }
        const seenToday = new Set();
        svc.songs.forEach((id) => {
          if (!known.has(id)) errors.push(tag + " (" + date + "): unknown song id " + JSON.stringify(id));
          if (seenToday.has(id)) errors.push(tag + " (" + date + "): " + id + " is listed twice on one day");
          seenToday.add(id);
          if (!uses.has(id)) uses.set(id, []);
          uses.get(id).push(date);
        });
      });
      songs.forEach((s) => {
        if (!s || typeof s.id !== "string") return;
        const dates = uses.get(s.id) || [];
        const years = [...new Set(dates.map((d) => d.slice(0, 4)))].sort().join(", ");
        if (dates.length !== (s.timesLogged || 0)) {
          errors.push(s.id + ": timesLogged is " + (s.timesLogged || 0) + " but data/setlists.json has " + dates.length + " days. Ask Teddy before changing either.");
        }
        if (years !== (s.yearsSeen || "")) {
          errors.push(s.id + ": yearsSeen is " + JSON.stringify(s.yearsSeen || "") + " but data/setlists.json has " + JSON.stringify(years) + ".");
        }
      });
    }
  }
}

// Banned ministries (AGENTS.md, RUBRIC.md): a Bethel, Hillsong, or Elevation
// name on the copyright, publisher, or administrator line is a credit and means Avoid.
// A writer's ministry ties on their own do not count. songs.json's copyrightAdmin
// field feeds only the CCLI page, so data/banned-ministries.json records the
// credit line and is the source of truth. This check does not infer a credit from
// writers or notes, and it does not edit songs.json.
if (isLive) {
  const bannedPath = path.join(path.dirname(abs), "data", "banned-ministries.json");
  if (!fs.existsSync(bannedPath)) {
    errors.push("data/banned-ministries.json: missing file");
  } else {
    let banned = null;
    try {
      banned = JSON.parse(fs.readFileSync(bannedPath, "utf8"));
    } catch (err) {
      errors.push("data/banned-ministries.json: invalid JSON (" + err.message + ")");
    }
    if (banned) {
      const byId = new Map(songs.filter((s) => s && typeof s.id === "string").map((s) => [s.id, s]));
      function entryId(entry) {
        return typeof entry === "string" ? entry : entry && entry.id;
      }
      function entrySource(entry) {
        return entry && typeof entry === "object" && entry.source ? entry.source : "";
      }
      const avoidEntries = banned.avoid || [];
      const reviewedEntries = banned.reviewedNotBanned || [];
      const avoidIds = new Set();
      avoidEntries.forEach((entry) => {
        const id = entryId(entry);
        if (!id) {
          errors.push("data/banned-ministries.json: avoid entry is missing an id");
          return;
        }
        avoidIds.add(id);
        const s = byId.get(id);
        if (!s) {
          errors.push("data/banned-ministries.json: unknown song id " + JSON.stringify(id));
        } else if (s.status === "graded" && s.recommendation !== "Avoid") {
          const source = entrySource(entry);
          errors.push(
            id + ": carries a Bethel, Hillsong, or Elevation credit on the copyright, publisher, or " +
            "administrator line (data/banned-ministries.json) so it must be Avoid, but songs.json has " +
            JSON.stringify(s.recommendation) +
            (source ? ". Source: " + source : ".") +
            " A writer's ministry ties on their own do not count. The grade change belongs in a separate " +
            "grade PR; do not edit songs.json from this check. Get Teddy's ruling before changing either file."
          );
        }
      });
      reviewedEntries.forEach((entry) => {
        const id = entryId(entry);
        if (!id) {
          errors.push("data/banned-ministries.json: reviewedNotBanned entry is missing an id");
          return;
        }
        if (!byId.has(id)) errors.push("data/banned-ministries.json: unknown song id " + JSON.stringify(id));
        if (avoidIds.has(id)) errors.push("data/banned-ministries.json: " + id + " is in both avoid and reviewedNotBanned");
      });
    }
  }
}

// Score-set label consistency (data/ce-rulings.md): same five scores receive the same label
// unless Teddy approves a written exception. Bethel Avoid songs are excluded.
const APPROVED_LABEL_SPLITS = {};
const scoreSets = new Map();
songs.forEach((s) => {
  if (!s || s.status !== "graded" || s.recommendation === "Avoid") return;
  const sc = s.scores || {};
  if (!grades.DIMENSIONS.every((d) => grades.isScore(sc[d.key]))) return;
  const tuple = grades.DIMENSIONS.map((d) => sc[d.key]).join("/");
  if (!scoreSets.has(tuple)) scoreSets.set(tuple, new Map());
  const byLabel = scoreSets.get(tuple);
  if (!byLabel.has(s.recommendation)) byLabel.set(s.recommendation, []);
  byLabel.get(s.recommendation).push(s.id);
});
scoreSets.forEach((byLabel, tuple) => {
  if (byLabel.size <= 1 || APPROVED_LABEL_SPLITS[tuple]) return;
  const detail = [...byLabel.entries()]
    .map(([label, list]) => label + " (" + list.join(", ") + ")")
    .join(" vs. ");
  errors.push(
    "score set " + tuple + ": conflicting labels: " + detail +
    ". Check data/ce-rulings.md and get Teddy's ruling before merging."
  );
});

if (errors.length) {
  console.error("Validation failed for", file);
  errors.forEach((e) => console.error(" -", e));
  process.exit(1);
}

console.log("OK", file, "(" + songs.length + " songs,", size, "bytes)");
