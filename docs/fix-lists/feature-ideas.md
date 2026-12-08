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

### 1. Import the setlist data

Read the setlist sheet and save one record per Sunday: the date, the song `id`s sung that Sunday, and an optional `occasion` tag. Add a check to `scripts/validate.js` that every `id` in the file exists in `songs.json`. Show Teddy the unmatched-title list and the differences from `timesLogged` before opening the pull request. Items 2, 4, and 6 need this data. Items 3 and 5 can use the totals already in `songs.json`.

### 2. Interactive Insights chart

One chart a reader can change with a few controls:

- **Group by:** Grade, Song family, or Era of writing.
- **Count:** by times sung (one use per song per Sunday) or each song once.
- **Year:** each year on its own, or all years side by side as stacked bars, each bar adding up to 100%, so changes from year to year are easy to see.

When the page opens, show the grade mix, counted by times sung, with every year side by side. Show percentages, and the actual counts on tap or hover. Label the current year "so far".

**Part done (Dec 2026, branch `claude/insights-year-mix`).** Insights has a "Year by year" chart: one 100% bar per calendar year, with a Grade / Song family / Era of writing switch. Tapping a year opens a table of shares and counts. The latest year reads "so far". It counts each song once per year it appears in `yearsSeen`, so it works without the setlist import. Teddy chose to fold "Shane & Shane / Worship Initiative" into "Modern hymn" in this chart (with "Chorus medley" into "Chorus" and "Hymn / Christmas" into "Hymn"); the existing "By song family" chart is unchanged. Family and era share the eight-color set checked for color blindness; grades keep the `LABEL_META` colors. Still to do after item 1: the "by times sung" count.

### 3. Workhorses and hidden gems

A scatter chart with one dot per graded song. Times sung runs along one side, and the grade runs along the other. Weak or Avoid songs sung often are candidates to retire, and Excellent or Strong songs sung rarely are candidates to bring back. Tapping a dot opens that song's page. Ask Teddy whether the grade axis should be the overall label or the average of the five scores. This works with the data the site has today, so it can be built before item 1 if Teddy wants.

### 4. Rubric category averages

The average of each of the five rubric scores across the songs actually sung, weighted by times sung, with the same year and family filters as item 2. This shows which category is the church's weak spot.

### 5. Family by grade, and era by grade

Two small grids, shaded by count. One answers "how do Vineyard songs grade compared with Sovereign Grace?" The other tests Teddy's hunch about the 1970s and 1980s songs (see the era categories in `songs.json`).

### 6. Coming and going

A list or small chart of songs that dropped out after a given year, and songs that are new in the latest year.

## Later ideas (not yet scoped)

- Grade trend over the years: is the overall song diet getting richer?
- Average grade for each Sunday's setlist, with the strongest and weakest sets.
- Rotation health: weeks between uses of each song, to spot songs that are overplayed or forgotten.
- Writer leaderboard: most-sung writers and their average grade. The `writers` field is free text and would need cleanup first.

## Done

- **3. Workhorses and hidden gems** (Dec 2026, branch `claude/adoring-euler-7wdwxi`). A dot chart was tried first and dropped: the dots were too small to tap on a phone. Teddy chose five boxes instead, one per overall label in its label color. Each box gives the song count, the action line, and a bar showing how many of its songs are sung often, sometimes, or rarely. "Often" and "rarely" are the top and bottom quarters of graded songs by times sung, so the lines move as grading continues. Each box opens a list: rarely sung songs for Excellent / Prefer and Strong, often sung songs for Acceptable, Weak, and Avoid. Plain HTML and CSS; reads `songs.json` directly and does not change `insights.json`.
