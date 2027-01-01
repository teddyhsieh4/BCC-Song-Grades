#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(process.cwd(), process.argv[2] || ".");
const errors = [];

const JS_FILES = [
  "lib/grades.js",
  "app.js",
  "insights.js",
  "gate.js",
  "theme.js",
  "feedback.js",
  "tour.js",
  "ccli.js",
  "potential-songs.js"
];

const amp = String.fromCharCode(38);
const ESC_INPUT = "&<>\"'";
const ESC_EXPECTED = amp + "amp;" + amp + "lt;" + amp + "gt;" + amp + "quot;" + amp + "#39;";

function checkEscFn(label, fn) {
  const actual = fn(ESC_INPUT);
  if (actual !== ESC_EXPECTED) {
    errors.push(
      label + ": esc() returned " + JSON.stringify(actual) + " instead of " + JSON.stringify(ESC_EXPECTED) +
      ". Build HTML entities at runtime (String.fromCharCode(38)) so source re-encoding cannot decode them."
    );
  }
}

let gradesMod = null;

JS_FILES.forEach((rel) => {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) return;
  const src = fs.readFileSync(abs, "utf8");
  try {
    new vm.Script(src, { filename: rel });
  } catch (err) {
    errors.push(rel + ": JavaScript syntax error (" + err.message + "). Fix the syntax error and bump ?v= on HTML pages.");
    return;
  }

  if (rel === "lib/grades.js") {
    try {
      const ctx = { module: { exports: {} }, exports: {} };
      vm.runInNewContext(src, ctx, { filename: rel });
      gradesMod = ctx.module.exports;
      if (typeof gradesMod.esc === "function") {
        checkEscFn(rel, gradesMod.esc);
      }
    } catch (err) {
      errors.push(rel + ": failed to load (" + err.message + ")");
    }
  } else if (rel === "app.js" || rel === "insights.js") {
    try {
      const ctx = {
        BCC_GRADES: gradesMod || {},
        document: { addEventListener: () => {} },
        window: { addEventListener: () => {} }
      };
      vm.runInNewContext(src, ctx, { filename: rel });
      if (typeof ctx.esc === "function") {
        checkEscFn(rel, ctx.esc);
      }
    } catch (err) {
      errors.push(rel + ": failed to evaluate (" + err.message + ")");
    }
  }
});

const htmlFiles = fs.readdirSync(root).filter((f) => f.endsWith(".html")).sort();
const assetVersions = new Map();

htmlFiles.forEach((file) => {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  if (!/<base\s+href="\/BCC-Song-Grades\/"\s*>/i.test(html)) {
    errors.push(file + ': missing <base href="/BCC-Song-Grades/"> tag');
  }
  const refs = [...html.matchAll(/(?:href|src)="([^"?#]+\.(?:css|js))(?:\?v=([^"]*))?"/gi)];
  refs.forEach((m) => {
    const asset = m[1];
    const ver = m[2];
    if (/^https?:\/\//i.test(asset)) return;
    const assetAbs = path.join(root, asset);
    if (!fs.existsSync(assetAbs)) {
      errors.push(file + ": referenced asset does not exist on disk: " + asset);
    }
    if (!ver || !/^\d+$/.test(ver)) {
      errors.push(file + ": asset " + asset + " must carry a numeric ?v= cache query string");
      return;
    }
    if (!assetVersions.has(asset)) assetVersions.set(asset, new Map());
    const byVer = assetVersions.get(asset);
    if (!byVer.has(ver)) byVer.set(ver, []);
    byVer.get(ver).push(file);
  });
});

assetVersions.forEach((byVer, asset) => {
  if (byVer.size <= 1) return;
  const detail = [...byVer.entries()]
    .map(([v, pages]) => "v=" + v + " (" + pages.join(", ") + ")")
    .join(" vs. ");
  errors.push(
    asset + ": mismatched ?v= cache versions across HTML pages: " + detail +
    ". Use one ?v= number per file on every HTML page."
  );
});

// Committed images that no page, stylesheet, script, or doc uses. Review screenshots
// belong on the pull request (see .github/pull_request_template.md), not in the repo,
// where GitHub Pages serves them publicly.
const IMAGE_RE = /\.(?:png|jpe?g|gif|svg|webp|ico)$/i;
let tracked = null;
try {
  tracked = require("child_process")
    .execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
    .split("\0")
    .filter(Boolean);
} catch (err) {
  tracked = null; // not a git checkout: skip this check
}
if (tracked) {
  const images = tracked.filter((f) => IMAGE_RE.test(f));
  if (images.length) {
    const textFiles = tracked.filter((f) => !IMAGE_RE.test(f) && !/\.pdf$/i.test(f));
    const blobs = textFiles.map((f) => {
      try { return fs.readFileSync(path.join(root, f), "utf8"); } catch (err) { return ""; }
    });
    images.forEach((img) => {
      const base = path.basename(img);
      if (!blobs.some((b) => b.includes(base))) {
        errors.push(
          img + ": committed image is not used by any page, stylesheet, script, or doc. " +
          "Delete it; put review screenshots on the pull request instead of committing them."
        );
      }
    });
  }
}

if (errors.length) {
  console.error("Site check failed (" + errors.length + " error(s)):");
  errors.forEach((e) => console.error(" -", e));
  process.exit(1);
}

console.log("OK site (" + JS_FILES.filter((f) => fs.existsSync(path.join(root, f))).length + " scripts, " + htmlFiles.length + " HTML pages)");
