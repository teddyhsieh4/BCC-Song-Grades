/* BCC Song Grades feedback receiver (Google Apps Script).
   Paste this whole file into Extensions > Apps Script of the private feedback
   Sheet, then deploy it as a web app. Steps: docs/feedback/SETUP.md.

   It only adds rows to the Sheet it is attached to. It never sends or reads
   anything else, and nobody can read the Sheet through it. Because it lives
   inside the Sheet, the Sheet's address is not written anywhere. */

/** @OnlyCurrentDoc  Limits the script to the one Sheet it is attached to. */

// Keep this list the same as REASONS in feedback.js.
var REASONS = [
  "Something looks broken",
  "A song's grade or report",
  "Song details are wrong (writer, CCLI, year)",
  "Idea for the site",
  "Other"
];
var MAX = { reason: 80, message: 2000, name: 100, email: 200, page: 60, songId: 100, device: 20 };
var DAILY_LIMIT = 100; // Notes accepted per day. Stops a flood if a bot finds the address.
var HEADERS = ["Received", "Reason", "Name", "Email", "Note", "Page", "Song id", "Device"];

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // The trap field is hidden from people. Bots that fill it in, or that send
    // the form faster than a person could, get a normal-looking answer and no row.
    if (data.website) return reply_(true);
    if (!(Number(data.elapsed) >= 2000)) return reply_(true);

    var name = clean_(data.name, MAX.name);
    var message = clean_(data.message, MAX.message);
    if (!name || !message) return reply_(false, "missing");

    var reason = REASONS.indexOf(data.reason) !== -1 ? data.reason : "Other";
    var row = [
      new Date(),
      reason,
      name,
      clean_(data.email, MAX.email),
      message,
      clean_(data.page, MAX.page),
      clean_(data.songId, MAX.songId),
      data.device === "phone" ? "phone" : "computer"
    ];

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (overDailyLimit_()) return reply_(false, "busy");
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
      if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
      sheet.appendRow(row);
    } finally {
      lock.releaseLock();
    }
    return reply_(true);
  } catch (err) {
    return reply_(false, "error");
  }
}

// Opening the web app address in a browser shows this line, which is a quick
// way to check that the deployment works.
function doGet() {
  return ContentService.createTextOutput("This address takes feedback notes from the BCC Song Grades site.");
}

function reply_(ok, error) {
  var body = { ok: ok };
  if (error) body.error = error;
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

// Trims the text and cuts it to length. A cell that starts with = + - or @ would
// run as a formula in the Sheet, so those get a leading apostrophe, which Sheets
// shows as plain text.
function clean_(value, max) {
  var text = String(value == null ? "" : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return text;
}

function overDailyLimit_() {
  var props = PropertiesService.getScriptProperties();
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  var saved = JSON.parse(props.getProperty("dailyCount") || "{}");
  var count = saved.day === today ? saved.count : 0;
  if (count >= DAILY_LIMIT) return true;
  props.setProperty("dailyCount", JSON.stringify({ day: today, count: count + 1 }));
  return false;
}
