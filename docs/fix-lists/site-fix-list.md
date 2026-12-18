# BCC Song Grades Site Fix List

This is the main copy of this list. It was moved here from the claude.ai Project on 6 Dec 2026. Update this file, not the old Project copy.

Started 16 Nov 2026 from a review of https://github.com/teddyhsieh4/BCC-Song-Grades. Last updated 17 Nov 2026, after pull request #28 was merged. 58 of 194 songs were graded.

## Start here (next session)

1. Open this repo. In Claude Code it is already open. In a chat session, ask Claude to add `teddyhsieh4/BCC-Song-Grades` with push access and clone it. The repo's `AGENTS.md` (pulled in by `CLAUDE.md`) loads automatically and is the binding rulebook.
2. Read "Rules learned the hard way" below before editing.
3. Pick the next item from "Open items". Every open item changes how the site looks or behaves, so confirm with Teddy before starting it, per `AGENTS.md`.
4. Work the same way as before: one new branch per item, browser-test at 360px, 390px, and 1280px, open a pull request, wait for the "validate" check to pass, then Teddy merges. Update the fix lists in the same pull request that finishes an item.

Connected tools that worked on 17 Nov: GitHub (push and pull requests), Google Drive (search and read), and Google Sheets (read and write cells).

## Open items

None. Every item from the 16 Nov review is done.

## Rules learned the hard way

1. **Cache numbers.** After any change to `app.js`, `insights.js`, `ccli.js`, `style.css`, `gate.js`, `feedback.js`, or `lib/grades.js`, raise the `?v=` number on every HTML page that loads that file, and keep one number per file across all pages. Current: style.css v=54, gate.js v=12, theme.js v=1, feedback.js v=1, lib/grades.js v=15, app.js v=32, insights.js v=31, ccli.js v=1.
2. **Checks.** Run these before every pull request:

   ```
   node scripts/validate.js songs.json
   node scripts/validate.js data/sample/songs.json
   node scripts/build-insights.js
   ```

   If `build-insights.js` changes only the `asOf` date, do not commit `insights.json`.
3. **`esc()`.** Do not rewrite the `esc()` helper in `app.js` or `insights.js` (see "Escape function" in `AGENTS.md`).
4. **Class and element names.** The Insights chart bar class is `.meter`. Never add a plain `.bar` rule: `header.site .bar` is the site header, and a shared name once squashed it to 18px. Header menu styles are scoped to `header.site nav`; never write bare `nav` rules, because the song page's Previous / Next block is also a `<nav>`.
5. **Same-page links** must include the file name (`rubric.html#red-flags`). The pages have `<base href="/BCC-Song-Grades/">`, which sends a bare `#red-flags` link to the catalog.
6. **Grades live in one place.** Grade fields (label, five scores, report path, `rubricVersion`, `gradeDate`) are only on the song row in `songs.json`. A new grade batch updates `songs.json`, `data/grade-history.json`, and `reports/<id>.md`. There is no separate grades file anymore.
7. **Song page structure depends on report headings.** The song page splits each report on its `## ` headings. Thesis, Overall recommendation, Alternative song suggestions, and Setlist notes stay open at the top. Every other section is a tap-to-open row. New reports must keep the `reports/TEMPLATE.md` headings or they will not sort correctly.
8. **Memo sentences in notes are hidden.** Song pages skip note sentences that contain "confirmed by you", "implied by your", "match your", "previous row / CCLI", or "corrected to". Write notes for the team, not as working memos.
9. **GitHub API from Claude sessions.** `gh pr create` fails (GraphQL is blocked). Open pull requests with `gh api repos/teddyhsieh4/BCC-Song-Grades/pulls -f title=... -f head=... -f base=main -F body=@file`.
10. **Dark mode.** Colors for dark mode live in one block in `style.css` (`html[data-theme="dark"]` rules inside `@media screen`; `theme.js` and the early `<head>` script set `data-theme`). For box and hover backgrounds, use the named colors `var(--paper)` (white boxes) and `var(--tint)` (light blue hover, notes, table heads); they switch in dark mode on their own. Any other new hard-coded light color (for example `background: #fff`) needs a matching line in the dark block, or it will show as a white patch in dark mode.
11. **Password gate.** Two storage keys: `bcc-song-grades-ok` (this tab, `sessionStorage`) and `bcc-song-grades-remember` (30 days, `localStorage`, saved as hash plus end date). The early `<head>` check on each page only hides the gate screen; `gate.js` re-checks the hash and shows the gate again if the entry is old or wrong. Keep both in step if either changes.

## Where the data lives

- **Site catalog:** `songs.json` in the repo. This is what the site shows.
- **Catalog spreadsheet:** "BCC Song Catalog Starting Dataset" (Google Sheets, in Teddy's "BCC Song Grader Assistant" Drive folder). Its "Song Catalog" tab has one row per song (194 rows). Column A is the slug, which matches the `id` in `songs.json`, and column K holds "Identification Notes". When a note changes in `songs.json`, change the same cell here so a future export matches. Do not put the spreadsheet's URL in the repo (`AGENTS.md`).
- **Setlists:** "BCC Song List V2" (same folder). One tab per year, 2023 to 2026. It has no notes column.

## Done (17 Nov 2026)

| PR | Branch | What it did |
|---|---|---|
| #15 | `grade-label-filter` | Catalog grade filter works for each label. Insights shows a grade-mix chart and a live "Not yet graded" count. Header no longer squashed (chart class renamed to `.meter`). Login title shows "Grades". Stale docs fixed. One cache number per file. Validator no longer fails on the sample catalog. |
| #16 | `cleanup-leftover-files` | Deleted unused `js/app.js` and `families.html`. Deleted `data/published-grades.json` (all 33 entries matched `songs.json`); grades live only in `songs.json`. |
| #17 | `shorter-phone-pages` | Song page: five score bars, key sections open at top, the rest collapsible with Open all. Catalog: compact phone stats, sticky search and filters, sort control, one-line rows without numbers. Phone heights: King Forevermore 16,444px to 3,694px; catalog 31,006px to 19,208px. |
| #18 | `navy-header-reading-width` | Solid navy header (Teddy's choice) with a gold underline on the current page. Desktop prose capped at 44rem. Header fits 360px phones. Teddy chose to keep the grade dropdown instead of chips. |
| #19 | `fonts-and-tap-sizes` | One variable Source Sans 3 file; unused Source Serif 4 dropped. Chip and stat text about 12.5px. 44px tap area on the Insights "i" button; taller phone menu links. Teddy checked the live site on his phone on 17 Nov: headings look normal and bold. |
| #20 | `song-nav-and-rubric-links` | "← Catalog" link at the top of song pages, returning to the same filters. Previous / Next follow the list the reader came from. Catalog keeps search, filters, and sort in the address. Quieter ungraded pages with "Also logged as". ID confidence removed. Rubric jump links and label legend. |
| #21 | `tidy-memo-notes` | 14 memo-style song notes reworded in `songs.json`; the site hides memo sentences if they return. The same 14 cells (column K, Song Catalog tab) were updated in the catalog spreadsheet the same day, and a check confirmed no other cell changed. |
| #22 | `remember-password-30-days` | The password is remembered on each device for 30 days (`localStorage`, hash plus end date), then asked again. A new password hash makes every device ask again. The early `<head>` check on each page reads the same entry. README explains it. |
| #23 | `insights-chart-polish` | Insights bars show count and share of the chart total (grade chart: share of graded songs). On phones the label and count share one line with the bar beneath; the three charts are about a quarter shorter at 390px. |
| #24 | `insights-sung-weighted-grades` | Second Insights grade chart weighted by times sung (`recommendationsByLogs`, `loggedGraded`, `loggedNotGraded` in `insights.json`). Short notes under each grade chart and a line on logs still ungraded (437 of 965 at merge). AGENTS.md phase 3 marked done. |
| #25 | `catalog-row-scores` | Graded catalog rows show the five scores in small type (`short` names on desktop, `tiny` names on phones, from `lib/grades.js` DIMENSIONS; full name on hover). New "Recently graded" sort (`?sort=recent`). Catalog at 390px grew from 21,084px to 22,883px. |
| #26 | `misc-fixes` | Navy "B" site icon with gold rule (`favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`) on every page. Church blue keyboard focus ring everywhere; header links keep gold. Song pages print without site chrome, and `wirePrint()` opens every report section for printing, then closes them. |
| #27 | `misc-fixes-2` | Catalog and song page footers shortened to one line. `build-my-life` note reworded without the em dash (also in the catalog spreadsheet, Song Catalog tab, K28). Dark mode follows the device setting; navy header and label colors unchanged. |
| #28 | `light-dark-switch` | Sun / moon switch in the header (`theme.js`) saves light or dark per device (`bcc-song-grades-theme`); no saved choice follows the device. Early `<head>` script sets `data-theme` on `<html>`. Dark colors key off `html[data-theme="dark"]`, screen only. Phone header padding tightened to fit at 360px. |
