/* Shared labels and score rules. Pages and scripts should read from here. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BCC_GRADES = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const SCORE_MIN = 1;
  const SCORE_MAX = 5;

  const DIMENSIONS = [
    { key: "theologicalAccuracy", short: "Theology", tiny: "Theol.", label: "Theological Accuracy and Biblical Fidelity" },
    { key: "christExalting", short: "Gospel", tiny: "Gospel", label: "Christ-Exalting and Gospel-Saturated" },
    { key: "objectivity", short: "Objectivity", tiny: "Obj.", label: "Objectivity vs. Subjectivity" },
    { key: "godsCharacter", short: "God’s character", tiny: "God", label: "Description of God’s Character" },
    { key: "congregationalUsefulness", short: "Usefulness", tiny: "Useful", label: "Congregational Usefulness and Clarity" }
  ];

  const OVERALL_LABELS = [
    "Excellent / Prefer",
    "Strong",
    "Acceptable with notes",
    "Weak",
    "Avoid"
  ];

  const GRADE_STATUS = ["not-graded", "graded"];
  const REPERTOIRE_STATUS = ["active", "retired", "not-in-repertoire"];

  const RUBRIC_VERSION = "v1";

  const ERAS = [
    "Before 1900 (hymns)",
    "1900–1969",
    "1970–1979",
    "1980–1989",
    "1990–1999",
    "2000–2009",
    "2010–2019",
    "2020–2025",
    "Unknown / traditional"
  ];

  /* The year a song's words were written, for song-age charts, read from
     the free-text `year` in songs.json. The first 3- or 4-digit number is
     the words year ("1863 / 1997" is 1863; the 1997 is a newer tune). A few
     songs have no plain year and are set here by hand. Returns
     { year, label }, or null when no year can be read. */
  const WORDS_YEAR_BY_SONG = {
    "be-thou-my-vision": { year: 750, label: "c. 700s" },
    "i-have-decided-to-follow-jesus": { year: 1950, label: "by 1950" },
    "go-tell-it-on-the-mountain": { year: 1907, label: "by 1907" }
  };

  function wordsYear(song) {
    if (!song) return null;
    if (WORDS_YEAR_BY_SONG[song.id]) return WORDS_YEAR_BY_SONG[song.id];
    const raw = String(song.year == null ? "" : song.year).trim();
    const m = raw.match(/\d{3,4}/);
    if (!m) return null;
    const year = Number(m[0]);
    return { year, label: (/^c\./i.test(raw) ? "c. " : "") + year };
  }

  function isAllowedLabel(value) {
    return OVERALL_LABELS.indexOf(value) !== -1;
  }

  function isScore(value) {
    return Number.isInteger(value) && value >= SCORE_MIN && value <= SCORE_MAX;
  }

  const LABEL_META = {
    "Excellent / Prefer": { cls: "prefer", action: "Feature freely" },
    "Strong": { cls: "strong", action: "Use regularly" },
    "Acceptable with notes": { cls: "acceptable", action: "Spare use only" },
    "Weak": { cls: "weak", action: "Do not feature" },
    "Avoid": { cls: "avoid", action: "Do not use" }
  };

  function displayLabel(song) {
    if (song && song.recommendation) return song.recommendation;
    return "Not yet graded";
  }

  function badgeClass(song) {
    const label = displayLabel(song);
    return (LABEL_META[label] && LABEL_META[label].cls) || "wait";
  }

  function actionLine(song) {
    const label = displayLabel(song);
    return (LABEL_META[label] && LABEL_META[label].action) || "Identification only";
  }

  function esc(s) {
    const amp = String.fromCharCode(38);
    const map = {
      "&": amp + "amp;",
      "<": amp + "lt;",
      ">": amp + "gt;",
      '"': amp + "quot;",
      "'": amp + "#39;"
    };
    return String(s ?? "").replace(/[&<>"']/g, (c) => map[c]);
  }

  return {
    SCORE_MIN,
    SCORE_MAX,
    DIMENSIONS,
    OVERALL_LABELS,
    GRADE_STATUS,
    REPERTOIRE_STATUS,
    RUBRIC_VERSION,
    ERAS,
    LABEL_META,
    WORDS_YEAR_BY_SONG,
    wordsYear,
    isAllowedLabel,
    isScore,
    displayLabel,
    badgeClass,
    actionLine,
    esc
  };
});
