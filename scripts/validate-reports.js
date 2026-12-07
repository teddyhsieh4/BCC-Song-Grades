#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const grades = require("../lib/grades.js");

const root = path.resolve(process.cwd(), process.argv[2] || ".");
const songsPath = path.join(root, "songs.json");
const reportsDir = path.join(root, "reports");

if (!fs.existsSync(songsPath)) {
  console.error("Missing file:", songsPath);
  process.exit(1);
}

let songs;
try {
  songs = JSON.parse(fs.readFileSync(songsPath, "utf8"));
} catch (err) {
  console.error("Invalid JSON in", songsPath + ":", err.message);
  process.exit(1);
}
const songById = new Map();
songs.forEach((s) => {
  if (s && typeof s.id === "string") songById.set(s.id, s);
});
const errors = [];

const PLACEHOLDER_RE = /#\s*Placeholder for\b|\bPLACEHOLDER\b|Full approved report content/i;
const REQUIRED_HEADINGS = [
  "Thesis",
  "Overall recommendation",
  "Scores",
  "Voice and addressee",
  "How the text moves",
  "Lines you cannot cut",
  "Gospel inventory",
  "Persons of the Trinity named",
  "Could another worshiper sing this unchanged?",
  "Unbiblical, non-biblical, thin",
  "Tone",
  "What the congregation never says",
  "Setlist notes",
  "Identification notes",
  "Why this overall label"
];

function fail(id, msg) {
  errors.push(id + ": " + msg);
}

function escapeRx(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/’/g, "[\u2019']");
}

const reportFiles = fs.existsSync(reportsDir)
  ? fs.readdirSync(reportsDir).filter((f) => f.endsWith(".md") && f !== "README.md" && f !== "TEMPLATE.md")
  : [];

reportFiles.forEach((file) => {
  const id = file.replace(/\.md$/, "");
  const song = songById.get(id);
  if (!song) {
    fail("reports/" + file, "no matching song id in songs.json; remove the orphan report or add the catalog row");
    return;
  }
  if (song.status !== "graded") {
    fail("reports/" + file, "committed report belongs to a not-graded song; remove the draft or mark the song graded in songs.json");
  }
});

// Retired wording (data/retired-phrases.json). Scans every report file, plus TEMPLATE.md and README.md.
const retiredPath = path.join(root, "data", "retired-phrases.json");
if (fs.existsSync(retiredPath)) {
  let retired = [];
  try {
    retired = JSON.parse(fs.readFileSync(retiredPath, "utf8")).phrases.map((p) => ({
      rx: new RegExp(p.pattern, "i"),
      use: p.use
    }));
  } catch (err) {
    errors.push("data/retired-phrases.json: unreadable (" + err.message + ")");
  }
  const mdFiles = fs.existsSync(reportsDir) ? fs.readdirSync(reportsDir).filter((f) => f.endsWith(".md")) : [];
  mdFiles.forEach((file) => {
    fs.readFileSync(path.join(reportsDir, file), "utf8").split("\n").forEach((line, idx) => {
      retired.forEach((p) => {
        const m = line.match(p.rx);
        if (m) {
          fail(
            "reports/" + file + ":" + (idx + 1),
            "retired phrase " + JSON.stringify(m[0]) + ". Replace with " + p.use + " (see data/retired-phrases.json)"
          );
        }
      });
    });
  });
}

let checked = 0;

songs.forEach((s) => {
  if (!s || typeof s.id !== "string") return;
  if (s.status !== "graded") {
    const stray = ["recommendation", "scores", "report", "gradeDate"].filter((k) => s[k] != null && s[k] !== "");
    if (stray.length) {
      fail(s.id, "not-graded song carries grade field(s): " + stray.join(", "));
    }
    return;
  }

  checked += 1;
  const expectedRel = "reports/" + s.id + ".md";
  if (s.report !== expectedRel) {
    fail(s.id, "graded song report path must be " + expectedRel + " (got " + JSON.stringify(s.report) + ")");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.gradeDate || "")) {
    fail(s.id, "graded song gradeDate must be YYYY-MM-DD (got " + JSON.stringify(s.gradeDate) + ")");
  }

  const reportAbs = path.join(root, s.report || expectedRel);
  if (!fs.existsSync(reportAbs)) {
    fail(s.id, "missing report file " + (s.report || expectedRel));
    return;
  }

  const md = fs.readFileSync(reportAbs, "utf8");
  if (PLACEHOLDER_RE.test(md)) {
    fail(s.id, "report contains placeholder text; commit the full approved report");
    return;
  }

  const headerPart = md.split(/^## /m)[0];
  if (/^(?:-\s*)?\*\*Status:\*\*/im.test(headerPart)) {
    fail(s.id, "report has a forbidden Status line; remove it (publication is the file plus songs.json status)");
  }

  const eraMatch = headerPart.match(/^- \*\*Era:\*\*\s*(.*)$/m);
  const reportEra = eraMatch ? eraMatch[1].trim() : "";
  if (!eraMatch || reportEra !== s.era) {
    fail(
      s.id,
      "report Era line (" + JSON.stringify(reportEra || "missing") + ") does not match songs.json (" +
      JSON.stringify(s.era) + "). Use the catalog era exactly."
    );
  }

  const h2s = [...md.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim());
  const h2Lower = new Set(h2s.map((h) => h.toLowerCase()));
  REQUIRED_HEADINGS.forEach((req) => {
    if (!h2Lower.has(req.toLowerCase())) {
      fail(s.id, "report missing required heading: ## " + req);
    }
  });

  const overallMatch = md.match(/^## Overall recommendation\s*\n+([^\n]+)/im);
  const rawLine = overallMatch && overallMatch[1].trim();
  if (!overallMatch || /^##\s/.test(rawLine)) {
    fail(s.id, "report Overall recommendation section is missing or empty");
  } else {
    const firstLine = rawLine.replace(/\*\*/g, "").trim();
    const rec = s.recommendation || "";
    const rest = firstLine.slice(rec.length);
    const ok = rec && firstLine.startsWith(rec) && (rest === "" || !/^[A-Za-z]/.test(rest));
    if (!ok) {
      fail(
        s.id,
        "report Overall recommendation (" + JSON.stringify(firstLine) + ") does not match songs.json (" +
        JSON.stringify(s.recommendation) + ")"
      );
    }
  }

  const hasAlt = h2Lower.has("alternative song suggestions");
  const isWeakOrAvoid = s.recommendation === "Weak" || s.recommendation === "Avoid";
  if (!isWeakOrAvoid && hasAlt) {
    fail(s.id, "report includes ## Alternative song suggestions on a " + s.recommendation + " song; omit that heading");
  }

  grades.DIMENSIONS.forEach((dim) => {
    const expected = s.scores && s.scores[dim.key];
    const labelRx = escapeRx(dim.label);
    const tblMatch = md.match(new RegExp("\\|\\s*" + labelRx + "\\s*\\|\\s*(\\d)\\s*\\|"));
    if (!tblMatch || Number(tblMatch[1]) !== expected) {
      fail(
        s.id,
        "report Scores table for " + dim.label + " (" + (tblMatch ? tblMatch[1] : "missing") +
        ") does not match songs.json (" + expected + ")"
      );
    }
    const secMatch = md.match(new RegExp("^##\\s+" + labelRx + ":\\s*(\\d)", "m"));
    if (!secMatch || Number(secMatch[1]) !== expected) {
      fail(
        s.id,
        "report heading ## " + dim.label + " (" + (secMatch ? secMatch[1] : "missing") +
        ") does not match songs.json (" + expected + ")"
      );
    }
  });
});

if (errors.length) {
  console.error("Report validation failed (" + errors.length + " error(s)):");
  errors.forEach((e) => console.error(" -", e));
  process.exit(1);
}

console.log("OK reports (" + checked + " published reports verified against songs.json)");
