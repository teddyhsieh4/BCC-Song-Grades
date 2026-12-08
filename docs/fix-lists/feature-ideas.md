# BCC Song Grades Feature Ideas

New features for the site, kept apart from `site-fix-list.md` (which holds small repairs). Started 7 Dec 2026 from a brainstorm with Teddy about the Insights page.

Each item here is bigger than a fix, and some depend on others. Work them in the order below. Each item still gets its own branch and pull request, browser tests at 360px, 390px, and 1280px, and a passing "validate" check before Teddy merges. When an item is done, move it to "Done" at the bottom in the same pull request.

## Decisions Teddy has already made (7 Dec 2026)

These answer the questions an agent would otherwise have to ask. Do not ask them again.

- **New data source approved.** Teddy approves importing per-Sunday setlist data from the church's setlist Google Sheet. Teddy will give the sheet link in the session. Do not write the sheet URL into the repo (see `AGENTS.md`).
- **Save the data in the repo.** Read the sheet, then save the setlist data as a file in the repo so the site and `scripts/build-insights.js` work without Claude or Google. Refresh that file when Teddy adds new Sundays.
- **What counts as one use.** A song counts once per Sunday, no matter how many services ran that day or how many times it was sung that day.
- **Medleys.** Each song in a medley counts as one use of that song.
- **Special services.** The only special services on the sheet are Christmas, Good Friday, and Easter. Tag them (for example `occasion: "christmas"`), but they may not be clearly or consistently labeled on the sheet. Tag what can be told from the sheet, and when unsure, list the date for Teddy rather than guessing. These services are counted like any other Sunday.
- **Matching titles.** Match sheet titles to catalog songs using `title` and the `variants` list in `songs.json`, and join on song `id`, never on title. Before saving anything, show Teddy a short list of titles that did not match or matched loosely, and wait for his answers.
- **Years.** Use calendar years (January to December).
- **Future Sundays.** A setlist dated after the day the data was refreshed has not happened yet and may still change. Keep it out of every count. Label the current year "so far" (for example "2026 so far") until Teddy says the year is complete.
- **Ungraded songs.** Show them in charts as a cool gray "Not graded yet" group. Do not hide them.
- **Small families.** In the new charts, fold small families into their parent: "Chorus medley" into "Chorus", "Hymn / Christmas" into "Hymn". Ask Teddy where "Shane & Shane / Worship Initiative" (3 songs) belongs. Ask before changing the existing "By song family" chart.
- **Phones first.** Staff mostly use phones. Design for a phone screen first, then check that the desktop view still looks right.
- **Privacy.** Not a concern for this data. It is song information only. Leave out any people's names if the sheet has them (who led, who played), since the charts do not need them.

## Things to watch for

- **Counts must not change with the clock.** `scripts/validate.js` fails when `insights.json` is stale. If "has this Sunday happened yet" were decided from today's date at build time, the build would drift from day to day and fail validation. Store the date the data was refreshed in the setlist file (for example `asOf`) and decide past versus future from that date.
- **Check against the existing totals.** `songs.json` already has `timesLogged` and `yearsSeen` for every song, counted from 2018 through 6 Dec 2026 with the once-per-day rule (2,483 uses in all). The title matching for that count was settled with Teddy on 7 Dec 2026, so a per-Sunday import should reproduce those totals. After the import, compare the new per-year counts with those fields and show Teddy any songs that differ. Ask Teddy before changing `timesLogged` or `yearsSeen` in `songs.json`.
- **Ask first about a chart tool.** The site has no framework and no build step (see `AGENTS.md`). Drawing the charts with plain HTML, CSS, or SVG keeps it that way. If a charting library seems needed, ask Teddy first.
- **Keep the existing colors.** Use the label colors from `lib/grades.js` (`LABEL_META`) and `style.css`, in light and dark mode. Always show label text, not color alone.
- **Write the page text for readers.** Explanation text on Insights is for church staff, not for agents. Follow `skills/bcc-prose/SKILL.md`.

## Open items (in order)

Items 1 to 5 are done; see "Done" below. Item 6 reads `data/setlists.json`.

### 6. Coming and going

A list or small chart of songs that dropped out after a given year, and songs that are new in the latest year.

## Later ideas (not yet scoped)

- Grade trend over the years: is the overall song diet getting richer?
- Average grade for each Sunday's setlist, with the strongest and weakest sets.
- Rotation health: weeks between uses of each song, to spot songs that are overplayed or forgotten.
- Writer leaderboard: most-sung writers and their average grade. The `writers` field is free text and would need cleanup first.

## Done

- **1. Import the setlist data** (7 Dec 2026, branch `feat/import-setlists`). `data/setlists.json` holds 522 service days from Feb 2018 through 6 Dec 2026 (2,483 song uses), read from a CSV export of the setlist sheet. `scripts/validate.js` checks that every song `id` exists and that each song's days match `timesLogged` and `yearsSeen`. Teddy's answers on 7 Dec 2026, beyond the decisions above:
  - Friday Praise & Prayer, retreat sessions, and New Year's Eve stay in the file as their own days, tagged `pp`, `retreat`, and `new-year`. The Sunday-only rule above became once per service day, which is how `timesLogged` already counted.
  - Christmas Sundays for unlabeled years: 22 Dec 2019, 20 Dec 2020, 19 Dec 2021, 25 Dec 2022, 24 Dec 2023, 22 Dec 2024.
  - Retreat dates: 13 to 15 Aug 2021, 16 to 18 Aug 2024, 7 to 9 Aug 2026. The 2022 retreat is dated 14 Aug 2022 on the sheet and stays that way.
  - "Nothing But the Blood" on 7 Jun 2026 was the Redman song.
  - Left out on purpose: the Hillsong songs in `data/banned-songs-sung.md`, *Because He Lives*, the undated first block on the 2018 tab, communion and instrumental filler cells, and an instrumental *Mary, Did You Know?* on 22 Dec 2019.
  - Dates kept as the sheet has them, though the weekday looks off: 15 Sep 2018 (a Saturday), 21 Dec 2018 (a Friday with no label), 29 Feb 2024 (P&P on a Thursday), 8 Aug 2024 (Communion on a Thursday), and the New Year's Eve service dated 1 Jan 2026.
  - To refresh: export the sheet, add the new days after `asOf`, move `asOf` to the refresh date, update `timesLogged` and `yearsSeen` to match, then run `node scripts/build-insights.js` and `node scripts/validate.js songs.json`.
- **2. Interactive Insights chart** (Dec 2026, branches `claude/insights-year-mix` and `feat/insights-times-sung`). Insights has a "Year by year" chart: one 100% bar per calendar year, with a Grade / Song family / Era of writing switch and a Times sung / Each song once switch. It opens on the grade mix counted by times sung. Tapping a year opens a table of shares and counts. The latest year reads "so far". "Times sung" counts each song once per service day in `data/setlists.json`, the same rule as `timesLogged`, so P&P, retreat, and New Year's Eve days count too. "Each song once" counts each song once per year in its `yearsSeen`. If the setlist file does not load, the page falls back to "Each song once" and hides that switch. Teddy chose to fold "Shane & Shane / Worship Initiative" into "Modern hymn" in this chart (with "Chorus medley" into "Chorus" and "Hymn / Christmas" into "Hymn"); the existing "By song family" chart is unchanged. Family and era share the eight-color set checked for color blindness; grades keep the `LABEL_META` colors. The page reads the data directly and does not change `insights.json`.
- **5. Family by grade, and era by grade** (Dec 2026, branch `feat/insights-family-era-grades`). Insights has a "Grades by family and era" section under "By rubric category": two grids, one row per family (the eight folded families) or per era of writing, one column per overall label plus "Not yet" (not graded). Each cell prints its count and is shaded church blue by its share of the row, so small and large families compare fairly; 60% of a row or more gets the darkest shade, and the shade is capped so the number stays readable in light and dark mode. Teddy approved short column headings on phones ("Prefer", "Strong", "Accept-able", "Weak", "Avoid", "Not yet"), each in its label color, with the full label on hover and for screen readers. An "Each song once / Times sung" switch changes the count; "Each song once" is the default, and "Times sung" adds up `timesLogged`. Tapping a count lists those songs under the grid, most sung first, each linking to its song page; the list is used instead of a Catalog link because the Catalog's family filter does not know the folded families. Reads `songs.json` directly and does not change `insights.json`. When built, the era grid confirmed Teddy's hunch: songs written from 1970 to 1999 have one Excellent / Prefer among them, and most of the rest are Weak or Acceptable.
- **4. Rubric category averages** (Dec 2026, branch `feat/insights-category-averages`). Insights has a "By rubric category" chart under "Year by year": five bars, one per rubric category, each with its average to one decimal on the 1 to 5 scale, in church blue. A line above the bars names the lowest category (or categories, when tied at one decimal), and that row is highlighted. Two dropdowns filter it: Year (All years, or one year, with the latest marked "so far") and Song family (All families, or one of the eight families with the same folds as "Year by year"). Each graded song counts once per service day in `data/setlists.json`; songs not yet graded are left out, and the line under the chart says how many times sung the averages cover. Teddy chose times sung only, with no "Each song once" switch. If the setlist file does not load, the weights fall back to `timesLogged` and the Year dropdown is hidden. Reads the data directly and does not change `insights.json`.
- **3. Workhorses and hidden gems** (Dec 2026, branch `claude/adoring-euler-7wdwxi`). A dot chart was tried first and dropped: the dots were too small to tap on a phone. Teddy chose five boxes instead, one per overall label in its label color. Each box gives the song count, the action line, and a bar showing how many of its songs are sung often, sometimes, or rarely. "Often" and "rarely" are the top and bottom quarters of graded songs by times sung, so the lines move as grading continues. Each box opens a list: rarely sung songs for Excellent / Prefer and Strong, often sung songs for Acceptable, Weak, and Avoid. Plain HTML and CSS; reads `songs.json` directly and does not change `insights.json`.
