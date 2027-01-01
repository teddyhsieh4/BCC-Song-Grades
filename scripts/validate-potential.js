#!/usr/bin/env node
// Checks data/potential-songs.json, the tentative pre-grades for the team's
// Potential Songs list. These songs stay out of songs.json, setlists, Insights,
// and Musical Range until they are first sung and moved into the catalog.
const fs = require("fs");
const path = require("path");
const grades = require("../lib/grades.js");

const root = path.resolve(__dirname, "..");
const errors = [];
const rel = "data/potential-songs.json";

function readJson(p) {
  return JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
}

let data;
try {
  data = readJson(rel);
} catch (err) {
  console.error(rel + ": cannot read (" + err.message + ")");
  process.exit(1);
}

const catalog = readJson("songs.json");
const catalogById = new Map(catalog.map((s) => [s.id, s]));
const setlistsRaw = fs.readFileSync(path.join(root, "data", "setlists.json"), "utf8");
const insightsRaw = fs.existsSync(path.join(root, "insights.json")) ? fs.readFileSync(path.join(root, "insights.json"), "utf8") : "";

const songs = Array.isArray(data.songs) ? data.songs : null;
if (!songs) errors.push(rel + ": songs must be an array");

const seen = new Set();
const reportFiles = new Set();
const SCORE_KEYS = grades.DIMENSIONS.map((d) => d.key);

(songs || []).forEach((s, i) => {
  const tag = rel + " songs[" + i + "]" + (s && (s.id || s.catalogId) ? " (" + (s.id || s.catalogId) + ")" : "");
  if (!s || typeof s !== "object") { errors.push(tag + ": not an object"); return; }
  if (s.kind !== "new" && s.kind !== "existing") errors.push(tag + ": kind must be new or existing");
  if (!s.listedTitle) errors.push(tag + ": missing listedTitle");
  if (!grades.isAllowedLabel(s.recommendation)) errors.push(tag + ": label " + JSON.stringify(s.recommendation) + " is not an official label");
  const sc = s.scores || {};
  SCORE_KEYS.forEach((k) => {
    if (!grades.isScore(sc[k])) errors.push(tag + ": score " + k + " must be an integer 1 to 5");
  });
  ["timesLogged", "yearsSeen", "usage"].forEach((k) => {
    if (k in s) errors.push(tag + ": tentative songs carry no usage field (" + k + ")");
  });

  if (s.kind === "existing") {
    const c = catalogById.get(s.catalogId);
    if (!c) { errors.push(tag + ": catalogId " + JSON.stringify(s.catalogId) + " is not in songs.json"); return; }
    if (c.recommendation !== s.recommendation) errors.push(tag + ": label " + JSON.stringify(s.recommendation) + " differs from songs.json " + JSON.stringify(c.recommendation));
    SCORE_KEYS.forEach((k) => {
      if (c.scores && c.scores[k] !== sc[k]) errors.push(tag + ": " + k + " " + sc[k] + " differs from songs.json " + c.scores[k]);
    });
    if (s.report !== "song.html?id=" + s.catalogId) errors.push(tag + ": report should link to song.html?id=" + s.catalogId);
    return;
  }

  if (s.kind !== "new") return;
  if (!s.id || typeof s.id !== "string") { errors.push(tag + ": missing id"); return; }
  if (seen.has(s.id)) errors.push(tag + ": duplicate id");
  seen.add(s.id);
  if (catalogById.has(s.id)) errors.push(tag + ": id is already a catalog id; list it as existing instead");
  if (s.tentative !== true) errors.push(tag + ": new songs must be marked tentative: true");
  if (s.era && grades.ERAS.indexOf(s.era) === -1) errors.push(tag + ": era " + JSON.stringify(s.era) + " is not on the official list");
  const expected = "reports/potential/" + s.id + ".md";
  if (s.report !== expected) errors.push(tag + ": report should be " + expected);
  const rp = path.join(root, expected);
  if (!fs.existsSync(rp)) { errors.push(tag + ": missing report " + expected); return; }
  reportFiles.add(s.id + ".md");
  const md = fs.readFileSync(rp, "utf8");
  const recPart = md.split("## Overall recommendation")[1];
  const rec = recPart ? recPart.trim().split("\n")[0].trim() : "";
  if (rec !== s.recommendation) errors.push(expected + ": label " + JSON.stringify(rec) + " differs from " + rel + " " + JSON.stringify(s.recommendation));
  const scorePart = md.split("## Scores")[1] || "";
  const rows = scorePart.split("\n---")[0].split("\n").filter((l) => /^\|/.test(l) && !/Category|^\|\s*-/.test(l));
  const vals = rows.map((l) => Number(l.split("|")[2]));
  const want = SCORE_KEYS.map((k) => sc[k]);
  if (vals.length !== 5 || vals.some((v, j) => v !== want[j])) {
    errors.push(expected + ": score table " + vals.join("/") + " differs from " + rel + " " + want.join("/"));
  }
  if (setlistsRaw.includes('"' + s.id + '"')) errors.push(tag + ": tentative song id appears in data/setlists.json");
  if (insightsRaw.includes('"' + s.id + '"')) errors.push(tag + ": tentative song id appears in insights.json");
});

const potDir = path.join(root, "reports", "potential");
if (fs.existsSync(potDir)) {
  fs.readdirSync(potDir).filter((f) => f.endsWith(".md")).forEach((f) => {
    if (!reportFiles.has(f)) errors.push("reports/potential/" + f + ": no matching new song in " + rel);
  });
}

const page = path.join(root, "potential-songs.html");
if (!fs.existsSync(page)) errors.push("potential-songs.html: missing page");

if (errors.length) {
  console.error("Potential songs check failed (" + errors.length + " error(s)):");
  errors.forEach((e) => console.error(" -", e));
  process.exit(1);
}
const n = songs || [];
console.log("OK potential songs (" + n.filter((s) => s.kind === "new").length + " tentative, " + n.filter((s) => s.kind === "existing").length + " already in catalog)");
