# BCC Song Grades

Staff site for Berean Community Church song identification and lyrical grades. Grades follow the church’s own standard: God-centered gathered worship, doctrinal accuracy, Col. 3:16, and Acts 17:11. The full standard is in `RUBRIC.md`.

Live site: https://teddyhsieh4.github.io/BCC-Song-Grades/

## What is here

- Catalog of 229 identified songs from setlists 2018 through Dec 2026
- Rubric page
- Insights page (grade mix, setlist history, most sung songs, family, era, and writers)
- BCC Musical Range page (in progress), linked from Insights, with its data in `data/musical-range/`
- How CCLI works page (what the license covers, where the fee goes, and which publishers BCC's reports point to)
- Song pages (identification now; grade reports as they are written)
- A short tour for first-time visitors, which stays hidden on that device after Skip or Done. "Take the tour" at the bottom of each page plays it again
- A "Feedback?" link at the bottom of each page that sends notes to a private Google Sheet (setup: `docs/feedback/SETUP.md`)
- `AGENTS.md` for coding tools, `RUBRIC.md` for the grading standard
- `lib/grades.js` for shared labels and score rules
- `scripts/validate.js` and `scripts/build-insights.js` for catalog checks

This folder is a static site. No build step. GitHub Pages serves the `main` branch from the repository root.

Site files sit at that root (`index.html`, `style.css`, `gate.js`, `theme.js`, `app.js`, `songs.json`, `insights.json`). Supporting files live under `lib/`, `scripts/`, `data/`, `docs/`, and `reports/`.

## Lyrics

This site does not store or display full copyrighted lyrics. CCLI covers congregational use (service slides, SongSelect, printed charts), not reprinting a song’s complete text on a website. Grade reports may quote short lines for analysis. Use SongSelect or the church chord sheet for the full lyric.

## Staff password

The shared password is stored only as a SHA-256 hash in `gate.js`. Ask Teddy for the password. Do not commit the plaintext password to this README.

The gate is a simple front door. It is not bank-grade security. Files next to the site can be fetched without the password.

After the right password, the browser remembers it on that device for 30 days, then asks again. Changing the password (a new hash in `gate.js`) makes every device ask again. To forget it sooner, clear the site's data in the browser settings.

The sun / moon button in the header switches between light and dark. With no choice saved, the site follows the device setting.

## Updating the list

Replace `songs.json` identity fields from the live catalog spreadsheet. Do not let that export overwrite published scores or labels. Keep slugs stable when a title has not changed, so old song links still work.

After changing `songs.json`, run:

```
node scripts/validate.js songs.json
node scripts/build-insights.js
```

Then hard-refresh the live site.

When you change `style.css`, `gate.js`, `theme.js`, `feedback.js`, `tour.js`, `app.js`, `insights.js`, `ccli.js`, or `lib/grades.js`, bump the `?v=` query on every HTML page that loads that file.
