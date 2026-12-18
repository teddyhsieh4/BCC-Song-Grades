# BCC Song Grades Prose Tics Fix List

This is the main copy of this list. It was moved here from the claude.ai Project on 6 Dec 2026. Update this file, not the old Project copy.

Written 16 Nov 2026 from a review of https://github.com/teddyhsieh4/BCC-Song-Grades (main branch, last commit 13 Nov 2026, 58 graded reports). This is a companion to `site-fix-list.md` in this folder. The same "Start here" steps in that file apply here (new branch, pull request, run the check scripts).

## What the tics list is and how it was used

The post at https://x.com/moritzschauer/status/2120049961920295069 is a picture of a table, and X blocked the page from being read directly. The post credits its source: the "declauding" skill at https://github.com/oaustegard/claude-skills/tree/main/declauding. This review used that source list (56 numbered patterns in `references/register.md`) and its scanner script. The post says its picture adds one last row that is not in the source. That row was not seen. If it matters, paste a screenshot of the picture into a later session.

How the review was done:

1. The source scanner was run on all 58 reports and on the site pages.
2. Every sentence was compared across reports to find wording that repeats from one song to the next.
3. Two reports were read in full (King Forevermore and Now Why This Fear), plus the flagged lines in the others.
4. The site's own prose rules (`skills/bcc-prose/`) were checked against the results.

Limit: 56 of the 58 reports were scanned and sampled, not read start to finish. The line numbers below are exact. The counts are from a script and may be off by one or two where a sentence was worded slightly differently.

## Main finding

The reports are already free of the famous tells. There are no em dashes in the writing and almost none of the stock words (delve, tapestry, testament). The existing prose rules worked for those.

What remains is harder to see in one report and obvious across several:

1. **The same sentences appear in song after song.** 48 of the 58 reports share a set of stock sentences. In four reports, about a third of all sentences also appear word for word in other reports.
2. **Each report repeats its own list of doctrines** in nearly every section, in the same order.
3. **The 10 longer reports use contrast endings** ("X, not Y") and runs of short sentences more than the rules allow.
4. **The report template causes much of this.** Its instructions are being copied into the reports as finished sentences. Fix the template first, or new grades will repeat the problem.

## Part 1: Grade reports

The reports fall into two groups, and each has different habits.

- **Group A (48 reports):** shorter, 70 to 90 sentences, with a "Rubric version v1. Grade date" line. Graded in batches from 22 Oct to 13 Nov 2026.
- **Group B (10 reports):** longer, 130 to 180 sentences, no grade date line. These are King Forevermore, Build My Life, Living Hope, He Is Worthy, His Mercy Is More, Behold Him, Your Will Be Done, All I Have Is Christ, Jesus Your Mercy, and Abide.

### A1. Stock sentences shared across reports (Group A)

A reader who opens three song pages in a row will see these same sentences each time. The fix for each is to say the thing that is true of that one song, or to drop the sentence when the scores table already says it.

| Stock sentence | Reports | Suggested fix |
|---|---|---|
| "It does not ask the room to confer on God what He already possesses." (and close variants) | 42 | This is the template's own question turned into an answer. Under Tone, say it only when a line does raise the problem. Otherwise leave it out. |
| "The language is plain." / "The diction is plain." | 49 | Name the one hard word or phrase, or say nothing. |
| "Singability is high and the teaching is the reason for the 5." | 31 | Say what the congregation learns from this lyric that earns the 5. |
| "The intensity stays inside the ..." | 27 | Name the line the feeling is attached to. |
| "The attributes are specific and tied to ..." / "specific and balanced." | 27 | List the attributes once. Drop the summary sentence. |
| "The lines stay inside ordinary biblical sense." | 22 | Cut. The Scripture references in the same paragraph already show it. |
| "The congregation can learn the ... by singing those lines." | 22 | Say which doctrine, in the song's own terms. |
| "A vague theist cannot sing those lines without correction." | 39 (with variants) | Keep the finding. Name the line that stops them. |
| "That is dense, precise, and Scripture-shaped. It is Excellent / Prefer. Feature it." | 17 | This repeats the rubric's definition of a 5. Give the reason in the song's terms. |
| "That is why it is Excellent / Prefer." | 16 | Cut. The heading and label already say it. |
| "The score is 4 rather than 5 because ..." | 17 | Fine in meaning. Vary the sentence, or state the gap directly ("The gospel lines are compact, so this is a 4."). |
| "The song does not stop at titles or atmosphere." | 14 | "Atmosphere" as a grade word is banned in `skills/bcc-prose/SKILL.md`. Say what the song does state. |
| "The congregation has already sung it in multiple years." / "It has already been logged in at least four years of the current window." | 25 | Give the log count and years for that song. |
| "Those are small gaps." / "That is a small gap." | 22 | Cut, or say why the gap is small for this song. |
| "The singer does not make high-claim present-tense vows without grounding." | 11 (the phrase "high-claim" is in 21) | Coined wording. Say "The singer makes no vow" or quote the vow. |
| "Pair the song with texts or songs that name the resurrection when the sermon of the day requires them." | 15 | Name one or two catalog songs, as the template asks. |
| "Do not tag it with a (vague) chorus that flattens X into generic Y." | 13 | "Flattens" is a metaphor. Say "Do not add a chorus after it that drops X." |
| "The claims are confessional and shareable." | 7 | Say who can sing it and why. |
| "Unbiblical: none. Non-biblical: none that affect the claim." | 10 | Fine as a short entry, but "none that affect the claim" hints at something unnamed. Name it or write "none." |

Reports with the most stock sentences (start here):

| Report | Stock sentences | Total sentences |
|---|---|---|
| jesus-thank-you | 24 | 71 |
| now-why-this-fear | 24 | 76 |
| the-glory-of-the-cross | 24 | 76 |
| you-made-us-your-own | 24 | 75 |
| in-christ-alone | 19 | 72 |
| behold-our-god | 17 | 89 |
| he-is-our-god | 17 | 79 |
| yet-not-i-but-through-christ-in-me | 17 | 79 |

Every other Group A report has between 6 and 16.

### A2. The same doctrine list restated in every section (Group A)

Each report builds one list in the Thesis and then repeats it under most headings. In `now-why-this-fear.md` the list "the canceled debt, the complete atonement, the absence of remaining wrath, and the High Priest" appears in the Thesis, Overall recommendation, How the text moves, Lines you cannot cut, Could another worshiper sing this, Thin, Christ-Exalting, Objectivity, Character, Usefulness, Tone, Setlist notes, and Why this label. The reader learns it once and then reads it twelve more times.

Reports where one phrase repeats most often (outside quoted lyrics):

| Report | Times one phrase repeats |
|---|---|
| come-behold-the-wondrous-mystery | 16 |
| god-is-for-us | 15 |
| grace | 15 |
| here-i-am-to-worship | 15 |
| o-great-god | 13 |
| bless-the-lord-o-my-soul-psalm-103-sovereign-grace | 13 |
| christ-the-sure-and-steady-anchor | 12 |
| name-above-all-names | 12 |
| only-a-holy-god | 12 |

Fix: state the full list once, in the Thesis or the gospel inventory table. In later sections, write only what that section adds. A section with nothing new can be one sentence.

### A3. Lyric paraphrase that runs the whole song (Group A)

"How the text moves" in many Group A reports retells the lyric line by line in close paraphrase. Examples: `here-i-am-to-worship.md` line 22 and `come-behold-the-wondrous-mystery.md` line 56. This reads like a summary written from the lyric sheet, and it sits close to the site rule that full lyrics stay off the pages. The template asks only for where the text starts, where it ends, and whether the claim changes. Two or three sentences is enough.

### A4. "Follows the ordinary sense of"

The phrase "ordinary sense" appears 144 times across 48 reports. In `now-why-this-fear.md` the accuracy section uses "follows the ordinary sense of" three times and then closes with "The ordinary sense of the texts is in view at each claim." The phrase comes from the rubric and the template. In a report, "is Isaiah 53:10 and Colossians 2:14" says the same thing in fewer words, which is how the Group B reports do it.

### A5. One-word and two-word openers under headings

These come from the template's prompts being answered like a form.

- "One song." opens Identification notes in 47 reports.
- "No." opens "Could another worshiper sing this unchanged?" in 37 reports.
- "Reverent." or "Reverent and declarative / honest / steady." opens Tone in about 45 reports.
- "Mixed." opens Voice and addressee in several.

The site's own pattern catalog already bans this (section 5, "Telegram fragments"). Fix: fold the word into a full sentence. "The tone is reverent, and the feeling is attached to the cross lines."

### A6. Sentences that end on "is named," "is stated," "is explicit," "is absent"

About 170 sentences across 43 reports end this way ("The resurrection is named." "The work of the Son is explicit." "The Spirit is not named."). Each is fine alone. In a row they read like a checklist read aloud. The gospel inventory table already holds this information. In prose, say what the line does with the doctrine, or point to the table.

### B1. Contrast endings: "X, not Y" (Group B)

The site's rules ban this as a habit ("this, not that"). The existing lint script misses it because the script looks for "not X, but Y" and these put the "not" second. The scanner found 44 across all reports. Most are in Group B.

| Report | Lines |
|---|---|
| he-is-worthy | 99, 113, 115, 123, 125, 168, 178 |
| jesus-your-mercy | 112, 130, 138, 164, 174 |
| his-mercy-is-more | 99, 127, 129, 183 |
| abide | 173, 211 |
| build-my-life | 194, 228 |
| living-hope | 153, 155 |
| all-creatures-of-our-god-and-king | 121, 145 |
| all-glory-be-to-christ | 102, 145 |
| all-i-have-is-christ | 115, 178 |
| from-everlasting-psalm-90 | 52, 135 |
| my-soul-will-wait-psalm-62 | 50, 115 |
| behold-him 148, behold-our-god 50, christ-our-hope-in-life-and-death 121, let-your-kingdom-come 121, the-love-of-god 115, the-solid-rock-my-hope-is-built 50, your-will-be-done 169 | one each |

Examples and fixes:

- `he-is-worthy.md` 99: "The hymn is not anti-Trinitarian. It is simply a hymn to the Son." Nobody said it was anti-Trinitarian. Fix: "The hymn is addressed to the Son."
- `he-is-worthy.md` 123: "The line is about God as He is, not about the worshiper's feelings." Fix: "The line is about God as He is."
- `his-mercy-is-more.md` 183: "The room is not asked to give mercy to God. It is asked to praise the mercy He has already shown." Fix: keep the second sentence only.
- `my-soul-will-wait-psalm-62.md` 50 and `the-solid-rock-my-hope-is-built.md` 50 use the same ending, "not a private emotional report."

Keep the contrast when it corrects a real mix-up. "Grade CCLI 4329411, not hymn CCLI 21332" in the catalog notes is a real correction and should stay.

### B2. "They never ..." lists (Group B)

Nine of the ten Group B reports fill "What the congregation never says" with four to six lines that each begin "They never." King Forevermore and His Mercy Is More have six. The content is a list, so write it as one: "The congregation never confesses its own sin, never says 'for us' or 'in our place,' and never names repentance, the Spirit, a present High Priest, or justification."

Related: `here-i-am-to-worship.md` uses "will never" five times (lines 22, 50, 133, 153, 166).

### B3. Sentences that land on a bare "does" or "is not"

- `king-forevermore-god-the-uncreated-one.md`, Christ-Exalting section: "In a four-stanza hymn that works as a setup, if the later stanzas complete it. Stanza 3 does."
- `abide.md` 87: "Death and rest are named. Burial is not."
- `as-the-deer.md` 133: "A seeker-friendly room grades this higher. This church does not."
- `build-my-life.md` 50: "It still says what this bridge does not."

Fix: finish the sentence. "Stanza 3 completes it." "Burial is not named."

### B4. Runs of short sentences

Group B reports have many sentences of five words or fewer: 45 of 143 in his-mercy-is-more, 45 of 131 in jesus-your-mercy, 42 of 182 in build-my-life, 40 of 131 in all-i-have-is-christ.

Two shapes to fix:

- **Lists written as separate sentences.** Setlist notes in `king-forevermore-god-the-uncreated-one.md`: "Doctrine of God. Creation. Exodus 3. Psalm 18 or 46. Psalm 90." Also `abide.md` 193 and `his-mercy-is-more.md` 200. Use commas.
- **A short sentence added for punch.** `as-the-deer.md` 133: "The song does not teach. It reports desire." `build-my-life.md` 186: "That loop is the worst use." Join these to the sentence before them.

### B5. Metaphors used for the grade

The site rules say not to explain a grade with an unusual metaphor. These remain:

- "true and underfed" in seven reports (it comes from the template's definition of Thin).
- "No single line is false enough to sink the song" in four reports, and "gaps that sink the song" in one more.
- "inner weather" in 13 reports (from the template).
- "goes soft," "the soft spot," "collapsing into mood" in King Forevermore.
- "It does not smuggle in a false claim" (King Forevermore) and "does not smuggle in a dualism."
- "a title floating free" (`jesus-your-mercy.md` 138), "it leans intimate," "sits closer to personal affection," "The intensity sits on."
- "after the sermon has already done the work of sin and atonement" (`abide.md` 193). The same "done the work" phrase is on the rubric page.
- "This lyric will not carry them" (King Forevermore) and "It should not carry a Sunday by itself" (one other report). The template's own prompt says "Texts and doctrines it can carry."

Fix: use the plain word. "True but thin." "No line is false." "The singer's feelings." "The line is vague."

### B6. Single items

- `build-my-life.md` 186: "The chorus is the part people remember. That is also the part that does the least doctrinal work." Fix: "The chorus is what people remember, and it states the least doctrine."
- `build-my-life.md` 196: "The room is quietly asked to confer a life-project on God." Cut "quietly." "Life-project" is a coined term.
- `jesus-your-mercy.md` 61: "Whatever else is lacking, this is what is needed." This reads like a slogan. Say what is needed.
- `my-soul-will-wait-psalm-62.md` 115: "not merely titles."
- `he-is-worthy.md` 178: "No disclaimer is required." Say who would add one and why not.
- `from-everlasting-psalm-90.md` 156: "stand as the." Use "are."
- `here-i-am-to-worship.md` 115: ", and the cost of seeing the singer's sin upon it is named." Hard to follow. Rewrite.
- `the-lord-is-my-salvation.md` 121: "these days." Give the years or cut.
- King Forevermore repeats "The church has already sung the song for at least four years" in two sections.
- Group A grade dates use two formats ("22 Oct 2026" and "2026-10-28"). Group B has no grade date line. Pick one.

## Part 2: Site pages

**Status 18 Nov 2026:** Catalog intro, Insights intro and family note, family glossary wording, and the two Bethel catalog notes are done in pull request #31 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/31). The song page message and the "confirmed by you" notes were already fixed on the site before this list was worked. The Rubric page lines were approved by Teddy on 18 Nov 2026 and are in pull request #32 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/32), with the same changes in `RUBRIC.md`.

The site copy is in better shape than the reports. These are the places worth a second look.

### Catalog page (`index.html`)

- Line 43, the intro: "For each report, the lyrics are analyzed for the church to worship in spirit and in truth (John 4:24), letting the word of Christ dwell richly (Col. 3:16), and testing what the church sings the way the Bereans tested teaching (Acts 17:11)." One long sentence with three verse references in a row and no clear subject. Suggested: "This is the working catalog of songs BCC sings. Each report tests a lyric against Scripture, the way the Bereans tested teaching (Acts 17:11)." The other two verses are already on the Rubric page.

### Insights page (`insights.html`)

- Line 43: "They do not tell you whether the lyric is strong." plus "Grade totals will land here." Suggested: "These numbers come from the setlists. They show how often we sing a song." (The Site Fix List, fix 2, already replaces the "will land here" sentence.)
- Lines 50 and 73 both explain that family follows the writer, and both use Is He Worthy as the example. Keep one.
- Line 73: "These labels are for diet, not for grade." Suggested: "Family labels describe the song diet. They do not affect the grade."

### Family glossary (Insights pop-up and `families.html`)

One idea ("belongs in this family") is written five different ways: "sit here," "fold into this line," "do not land here," "stay here," "from that house." Pick "belong" or "are in this family" and use it each time. "Vineyard-adjacent" and "Townend-adjacent" are coined terms. Name the writers or say "related."

### Rubric page (`rubric.html`) and `RUBRIC.md`

- Line 46, "This church": eight short sentences in a row. Join a few. "Preaching is expositional, and members are trained to study the text for themselves."
- Line 50: "songs that live mainly in private feeling, sit lower." Suggested: "score lower."
- Line 70: "usually land at 2 or 3." Suggested: "usually score 2 or 3."
- Line 71: "or does it stay inside personal feeling?" Suggested: "or is it mostly about personal feeling?"
- Line 115: "after Scripture has already done the work." Suggested: "after the Scripture reading."
- Line 131: "Not Christ Is Risen." A trailing fragment. Suggested: "Christ Is Risen is not an option because of its Bethel co-writer." (Check that reason against the catalog note before using it.)
- Line 134 (and `RUBRIC.md` line 45): "Every song gets a written analysis, not only a score." Suggested: "Every song gets a written analysis with its scores."

Any change to rubric wording needs Teddy's yes, since the rubric is the official standard.

### Song page message (`app.js` lines 252, 257, 262)

"No published grade yet. Identification is complete. The report will be written from the catalog setting and posted here after approval." Three stiff sentences, repeated in three places in the code. Suggested: "This song has not been graded yet." (Site Fix List item M already suggests one quiet line.)

### Catalog notes (`songs.json`)

- 9 notes say "confirmed by you," written to Teddy and not to the worship team. Example: `christ-in-me`. Already listed in Site Fix List item M.
- Two notes have em dashes: `christ-is-risen` and `build-my-life`. "Kaple/Bethel adjacency" in the Build My Life note is unclear. Name the connection.
- About 20 notes end with "Confirmed from chart notes 22 Sept 2026." Fine as a record. Consider a separate date field so the sentence does not repeat on every page.

## Part 3: Fix the sources so new reports come out clean

### 3a. `reports/TEMPLATE.md`

**Status 18 Nov 2026:** done on branch `docs/template-and-patterns-tics`, pull request #30 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/30, merged 18 Nov 2026), together with 3b and a matching change to `skills/bcc-prose/SKILL.md`.

The template's guidance is being copied into reports. Reword these prompts so they cannot be answered by echoing them:

- Tone: "Does any line ask the room to confer on God what He already has?" produced the 42 "does not ask the room to confer" sentences. Add: "Mention this only if a line does it."
- Objectivity: "report the singer's inner weather" put "inner weather" into 13 reports. Change to "the singer's feelings."
- Thin: "true and underfed" is repeated in seven reports. Change to "true but thin."
- "Lines you cannot cut ... could sink the song" produced "No single line is false enough to sink the song."
- Scores: the five-line key ("5 = dense and precise ...") is pasted into 20 reports. Keep it on the Rubric page only.
- Add one instruction near the top: "State the song's main doctrines once. Do not repeat the list under each heading. Do not reuse a sentence from another report."

### 3b. `skills/bcc-prose/references/patterns.md`

**Status 18 Nov 2026:** done in pull request #30 (new section 7).

Add the patterns this review found that the catalog does not cover:

- Stock sentences reused across reports (list the table from A1).
- Restating the thesis list under every heading.
- Contrast with the "not" second ("X, not Y." at the end of a sentence).
- Sentences that end on a bare "does," "is not," or "does not."
- Anaphora lists ("They never ..." four or more times).
- Metaphor verbs for placement: sits, lands, leans, carries, flattens, stays inside.

### 3c. `skills/bcc-prose/scripts/lint_prose.py`

**Status 18 Nov 2026:** done on branch `fix/prose-lint-dividers`, pull request #29 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/29). Merged into `main` 18 Nov 2026.

The script reports 22 or more hits on every report, clean or not. It treats the `---` divider lines and the `|---|---|` table lines as dashes. Because every file fails, real problems are hidden.

Fix: skip any line made only of dashes, pipes, colons, and spaces. Then add checks for the phrases in A1 and for a sentence ending in ", not ...". After that, a clean report will show "clean."

### 3d. Project knowledge base

**Status 18 Nov 2026:** done. Both lines added to the Prose Style section of the knowledge base.

The "Prose Style" section in `BCC Song Grader Project Knowledge Base.md` lists the stock words. Add two lines: no sentence reused from another report, and state the doctrine list once.

## What to leave alone

The scanner flagged these, and they are fine:

- Three-item lists that come from the lyric or from doctrine: "Father, Son, and Spirit," "suffered, bled, and died," "life, health, and peace."
- The identification bullets at the top of each report (Slug, Writers, CCLI).
- The template headings, including "Unbiblical, non-biblical, thin." They are fixed on purpose so a leader can skim the same spots each time.
- Theological terms: substitution, propitiation, imputed righteousness.
- "Never" and "no line" when the report has checked the whole lyric. A report that has read every line can say what is missing.
- Words such as "standing" and "grounds" in their ordinary church sense.
- Curly quotation marks. Most editors add them.
- Short findings that are true of that song, such as "The Spirit is not named," as long as the wording is not the only kind of sentence in the paragraph.

Do not make the reports bland while fixing them. Keep the judgments and the certainty. The source list warns that over-editing is worse than the tics.

## Report rewrite order (all 58)

Rule from Teddy (18 Nov 2026): for CCLI numbers, go by SongSelect, not the catalog. Pull request #37 (merged) corrects `christ-our-wisdom`, `glorious-christ`, and `i-will-glory-in-my-redeemer` in `songs.json`. Pull request #38 (merged) sets `christ-our-wisdom` year to 2024 and `glorious-christ` writers to Bob Kauflin. Decided by Teddy: leave the `i-will-trust-my-savior-jesus` writers as they are, and grade dates in reports do not have to match `songs.json`.

Work the batches in this order. Mark a report done only when its pull request is merged. A report marked done is not reworked for this list again.

### Batch 1: the 10 longer reports (Group B)

Done in pull request #33 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/33), merged 18 Nov 2026.

1. [x] `king-forevermore-god-the-uncreated-one`
2. [x] `build-my-life`
3. [x] `living-hope`
4. [x] `he-is-worthy`
5. [x] `his-mercy-is-more`
6. [x] `behold-him`
7. [x] `your-will-be-done`
8. [x] `all-i-have-is-christ`
9. [x] `jesus-your-mercy`
10. [x] `abide`

### Batch 2: Group A, most stock sentences first

Done in pull request #34 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/34), merged 18 Nov 2026. Open question: `behold-our-god` and `yet-not-i-but-through-christ-in-me` say grade date 22 Oct 2026 in the report but 2026-10-25 in `songs.json`.

11. [x] `jesus-thank-you`
12. [x] `now-why-this-fear`
13. [x] `the-glory-of-the-cross`
14. [x] `you-made-us-your-own`
15. [x] `in-christ-alone`
16. [x] `behold-our-god`
17. [x] `he-is-our-god`
18. [x] `yet-not-i-but-through-christ-in-me`

### Batch 3: Group A

Done in pull request #35 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/35), merged 18 Nov 2026. Open questions: `christ-our-wisdom` CCLI/year and `glorious-christ` CCLI/writers differ between report and `songs.json`; grade dates differ for `christ-our-wisdom`, `glorious-christ`, `the-solid-rock-my-hope-is-built`, and `o-lord-my-rock-and-my-redeemer`.

19. [x] `christ-our-hope-in-life-and-death`
20. [x] `christ-our-wisdom`
21. [x] `glorious-christ`
22. [x] `o-lord-my-rock-and-my-redeemer`
23. [x] `the-lord-is-my-salvation`
24. [x] `the-solid-rock-my-hope-is-built`
25. [x] `before-the-throne-of-god-above`
26. [x] `christ-the-sure-and-steady-anchor`

### Batch 4: Group A

Done in pull request #36 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/36), merged 18 Nov 2026. Open questions: `i-will-glory-in-my-redeemer` CCLI (3337435 in report, 3331619 in `songs.json`); `i-will-trust-my-savior-jesus` writer list; grade dates for `i-will-glory-in-my-redeemer`, `grace`, `name-above-all-names`.

27. [x] `come-behold-the-wondrous-mystery`
28. [x] `i-will-glory-in-my-redeemer`
29. [x] `grace`
30. [x] `name-above-all-names`
31. [x] `o-for-a-thousand-tongues-to-sing`
32. [x] `behold-the-lamb-communion-getty`
33. [x] `i-will-trust-my-savior-jesus`
34. [x] `speak-o-lord`

### Batch 5: Group A

Done in pull request #39 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/39), merged 18 Nov 2026. Open questions: Come Thou Fount CCLI (catalog 3199992; which arrangement?), From Everlasting writer name in the Everlasting God suggestions, and whether Weak reports should add titles not yet logged.

35. [x] `come-thou-fount-of-every-blessing`
36. [x] `everlasting-god`
37. [x] `he-will-be`
38. [x] `i-will-offer-up-my-life`
39. [x] `in-remembrance-of-me-do-this-in-remembrance`
40. [x] `it-was-finished-upon-that-cross`
41. [x] `the-love-of-god`
42. [x] `o-great-god`

### Batch 6: Group A

Done in pull request #41 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/41), merged 18 Nov 2026, except Psalm 103. Also fixed CCLI for Ancient of Days, God Is For Us (and year 2018), Only a Holy God, and Jesus, There's No One Like You. Open question: which Psalm 103 setting the band sings (Zach Jones 2006, CCLI 4764203, which the report grades, or Fournier / Zimmer 2021, CCLI 7190360). Catalog row has 7096672 and 2018.

43. [x] `you-are-my-king-amazing-love`
44. [x] `ancient-of-days`
45. [x] `from-everlasting-psalm-90`
46. [x] `god-is-for-us`
47. [x] `only-a-holy-god`
48. [x] `bless-the-lord-o-my-soul-psalm-103-sovereign-grace` (pull request #43, merged 18 Nov 2026: Teddy confirmed the Zach Jones setting; catalog CCLI 4764203, year 2005)
49. [x] `here-is-love-vast-as-the-ocean`
50. [x] `all-glory-be-to-christ`

### Batch 7: Group A

Done in pull request #42 (https://github.com/teddyhsieh4/BCC-Song-Grades/pull/42), merged 18 Nov 2026. Added the missing Alternative song suggestions to as-the-deer (Weak), mixing sung and not-yet-logged titles. Fixed my-soul-will-wait-psalm-62 catalog writers, year, and CCLI (7190363).

51. [x] `all-things`
52. [x] `let-your-kingdom-come`
53. [x] `here-i-am-to-worship`
54. [x] `all-creatures-of-our-god-and-king`
55. [x] `as-the-deer`
56. [x] `be-thou-my-vision`
57. [x] `my-soul-will-wait-psalm-62`
58. [x] `undivided-heart`

## Suggested order

1. Fix `lint_prose.py` (3c). It is small, and it makes every later check trustworthy.
2. Fix `TEMPLATE.md` and `patterns.md` (3a, 3b) before grading any of the 136 remaining songs.
3. Site pages (Part 2). Short, and visible on every visit. Ask Teddy before changing rubric wording.
4. Group B reports (B1 to B6). Ten files, with exact lines listed above.
5. Group A reports, starting with the eight in the A1 table. This is the largest job. Do it in batches of five to ten with the fixed lint script, and have Teddy spot-check one batch before the rest.

After each batch, run:

```
python3 skills/bcc-prose/scripts/lint_prose.py reports/<file>.md
node scripts/validate.js songs.json
```

No score, label, Scripture reference, CCLI number, or quoted lyric should change during this work. If a rewrite seems to need a different score, stop and ask Teddy.


## Part 4: Report sweep after the Rubric page rewording (added 6 Dec 2026)

The Rubric page and `RUBRIC.md` were reworded in the `rubric-wording-fixes` pull request. Some of the old rubric wording was copied into reports. Sweep the reports as a separate effort, on its own branch, after that pull request is merged. Same rule as above: no score, label, Scripture reference, CCLI number, or quoted lyric changes.

**Status 6 Dec 2026:** Done in the `report-sweep-rubric-wording` pull request, after Teddy approved the list of changes. "Teach and admonish" (10,000 Reasons quotes Col. 3:16) and "Bible-ish" (matches the rubric) were left as they are.

Phrases to look for (report counts from a search on 6 Dec 2026):

| Old wording | Reports | Replace with |
|---|---|---|
| "catalog setting" | 15, plus `reports/TEMPLATE.md` | "the version listed in the catalog," or just name the version. Fix the template first. |
| "strong association" with Hillsong, Elevation, or Bethel | 1 | Name the credit: "a Bethel credit" (and whose). |
| "usable families" | 1 | "usable sources" or name the writers. |
| "seeker-accessible" / "Berean-rigorous" | 1 | Plain words: "easy to sing but light on substance." |
| "Bible-ish" | 1 | Say what the line claims and which text it misses. |
| "teach and admonish" | 1 | Keep only if it is quoting Col. 3:16. |
| "that yes" | 1 | "approval." |

Also check the "Alternative song suggestions" headings stay "Already sung" and "Not yet logged" (40 reports use them, and the Rubric page now explains both). "Finished work" (53 reports) is ordinary language and does not need changing.


## Part 5: CCLI cleanup in reports (added 9 Dec 2026)

A search on 9 Dec 2026 compared the CCLI number in every report with the number on its `songs.json` row, then checked the open ones on SongSelect. Many reports still carry working notes from the grading pass: "(PraiseCharts)" after the number, "The catalog prints X. This check could not attach X to this lyric. The header uses Y," or "An older catalog row listed X." Teddy's rule: list the official CCLI number and drop the back-and-forth.

**How to clean each report**

- The header line is the number only: `- **CCLI:** 6167664`. No source in brackets, no old number. (`as-we-seek-jesus-draw-me-close` keeps both of its numbers, because the row is two songs.)
- In Identification notes, name the number once, with its source if useful ("CCLI 6167664, as on SongSelect").
- Drop the history of old catalog numbers. Keep an old number only when it belongs to a different song someone could confuse with this one (for example, 7121851 is CityAlight's *Ancient of Days*; 4874344 is Jeremy Camp's *Give Me Jesus*).
- Also check the `notes` field on the same `songs.json` row for the same leftover wording (for example, `amazing-grace` still says "Catalog 22000 and 4755360 could not be confirmed").
- Same rule as Parts 1 to 4: no score, label, Scripture reference, or quoted lyric changes.

### 5a. Catalog number is wrong (done 18 Dec 2026)

Teddy approved these on 18 Dec 2026. The `songs.json` rows and the reports now carry the SongSelect numbers below. The same pass fixed 15 more rows whose numbers were missing from SongSelect, opened a different song, or were blank: `all-glory-be-to-christ` 7008232, `all-creatures-of-our-god-and-king` 1503, `now-why-this-fear` 6167736, `the-love-of-god` 18448, `behold-the-lamb-communion-getty` 5003372, `turn-your-eyes-upon-jesus-hymn` 15960, `o-come-all-ye-faithful` 31054, `trust-and-obey` 22094, `this-is-my-fathers-world` 84733, `o-holy-night` 32015, `joyful-joyful-we-adore-thee` 25321, `a-mighty-fortress-is-our-god` 42964, `shepherd-of-my-soul` 24054, `come-thou-fount-of-every-blessing` 6578947, and `go-tell-it-on-the-mountain` 29080. `habitation-oh-lord-my-heart-longs-to-be`, `this-world-is-not-my-home`, and `matthew-11` were not found on SongSelect and stay blank.

Checked on SongSelect 9 Dec 2026. In each case the old catalog number does not open a song on SongSelect, or opens a different song.

| Song (`id`) | Catalog now | SongSelect | What SongSelect shows |
|---|---|---|---|
| `come-praise-and-glorify` | 5886875 (not found) | **6167664** | Come Praise And Glorify, Bob Kauflin / Tim Chester. Report already uses it. |
| `once-again` | 1567821 (not found) | **1564362** | Once Again, Matt Redman. Report already uses it. |
| `i-offer-my-life` | 165547 (not found) | **1375252** | I Offer My Life, Claire Cloninger / Don Moen. Report already uses it. |
| `christus-victor-amen` | 7223136 (a different song, "Danza") | **7245980** | Christus Victor (Amen). Teddy confirmed the writers match the catalog (Fowler, Getty, Getty, Boswell, Papa). |
| `i-stand-amazed-how-marvelous` | 3462040 (not found) | **25297** | I Stand Amazed (My Saviour's Love), Charles H. Gabriel |
| `here-is-love-vast-as-the-ocean` | 3469124 (not found) | **526631** | Here Is Love (Dim Ond Iesu), William Rees / William Edwards / Robert Lowry. Teddy confirmed the two verses the report grades. |
| `i-will-sing-the-wondrous-story` | 29418 (not found) | **47062** | I Will Sing The Wondrous Story (Wondrous Story), Rowley / Bilhorn. Teddy checked the lyrics: this is the text the church sings. |

Notes on 5a:

- Here Is Love: SongSelect also lists Matt Redman's arrangement (3287884). The report grades the plain Rees / Edwards text, so 526631 fits.
- Wondrous Story: the report says 2645726 is the 1937 British revision. SongSelect lists 2645726 under Rowley alone, so leave that sentence as it is.

**Come Thou Fount** (`come-thou-fount-of-every-blessing`): done. SongSelect has no listing for the Norton Hall Band arrangement, and the plain hymn (108389) lacks the closing verse "O that day when freed from sinning," which the band sings. Teddy chose Bob Kauflin's setting, 6578947 (Kauflin / Wyeth / Robinson), on 18 Dec 2026.

### 5b. Number confirmed on SongSelect; only the wording needs cleanup

| Song (`id`) | CCLI | Cleanup |
|---|---|---|
| `the-solid-rock-my-hope-is-built` | 25417 (Mote / Bradbury) | Header says "public domain text (catalog may list ...)". Change to 25417. |
| `theres-no-one-like-you` | 673869 (Eddie Espinosa, *Refiner's Fire*) | Drop "the reviewer should confirm the number before it is reported." |
| `amazing-grace` | 22025 (Newton / Excell / Rees / Walker) | Drop "The catalog prints CCLI 22000 ..." from the report and the catalog note. |

### 5c. Catalog and report already agree; only the wording needs cleanup

Header line has a bracket note to remove:

`10-000-reasons-bless-the-lord`, `christ-our-hope-in-life-and-death`, `he-is-our-god` (its bracket still says the catalog lists 7053061, which is no longer true), `holy-holy-holy`, `how-great-you-are`, `i-will-offer-up-my-life`, `i-will-trust-my-savior-jesus`, `my-life-is-an-offering`, `no-higher-calling-down-at-your-feet`, `offering`, `rock-of-ages`, `you-alone-can-rescue`.

Identification notes still say "The catalog prints X ... The header uses Y," which is no longer true because the catalog was fixed:

`all-sufficient-merit`, `at-the-cross-love-ran-red`, `awesome-is-the-lord-most-high`, `behold-the-lamb-passion-shane-shane`, `boldly-i-approach-the-art-of-celebration`, `come-all-ye-unfaithful`, `come-let-us-worship-and-bow-down`, `enough`, `glories-of-calvary`, `god-of-wonders`, `grace-and-peace`, `how-can-i-keep-from-singing`, `i-have-decided-to-follow-jesus`, `i-just-want-to-praise-you`, `jesus-lord-of-heaven`, `jesus-youre-the-sweetest-name-of-all`, `lord-i-want-to-know-you-more`, `not-to-us`, `unfailing-love`.

Identification notes tell the history of an old catalog number ("The catalog listed X. The catalog row now carries Y."):

`christ-our-hope-in-life-and-death`, `forever-grateful`, `hallelujah-what-a-savior`, `he-is-our-god`, `he-will-keep-you-psalm-121`, `holy-and-anointed-one`, `holy-holy-holy-vineyard`, `how-high-and-how-wide`, `i-lift-my-eyes-up-psalm-121`, `i-will-offer-up-my-life`, `i-will-trust-my-savior-jesus`, `jesus-i-my-cross-have-taken`, `jesus-theres-no-one-like-you`, `king-forevermore-god-the-uncreated-one`, `let-my-words-be-few`, `lord-most-high`, `my-jesus-i-love-thee`, `my-life-is-an-offering`, `my-savior-my-god`, `my-worth-is-not-in-what-i-own`, `no-higher-calling-down-at-your-feet`, `offering`, `only-a-holy-god`, `the-glory-of-the-cross`, `the-lord-is-my-salvation`, `you-made-us-your-own`.

### 5d. Leave as they are

- `habitation-oh-lord-my-heart-longs-to-be` has no CCLI number on file, and `RUBRIC.md` says so. Keep "none." (`go-tell-it-on-the-mountain` now uses 29080, the public domain listing, as Teddy chose on 18 Dec 2026.)
- CCLI numbers quoted for other songs in "Alternative song suggestions" all match their catalog rows.
- The numbers in 5c were confirmed against PraiseCharts or the publisher when each report was written. On 9 Dec, 32 of the 50 were rechecked on SongSelect, one page at a time. All 32 open the right song, so the number stands (three writer credits differ; see the next bullet). SongSelect then began refusing lookups. These 18 are still to recheck: `jesus-lord-of-heaven` 4176073, `jesus-youre-the-sweetest-name-of-all` 24023, `lord-i-want-to-know-you-more` 20560, `not-to-us` 4046093, `unfailing-love` 4403227, `hallelujah-what-a-savior` 29530, `jesus-i-my-cross-have-taken` 3874967, `jesus-theres-no-one-like-you` 7096630, `king-forevermore-god-the-uncreated-one` 7057478, `let-my-words-be-few` 3040980, `lord-most-high` 2037688, `my-jesus-i-love-thee` 27817, `my-savior-my-god` 4592255, `my-worth-is-not-in-what-i-own` 7024758, `only-a-holy-god` 7073332, `the-glory-of-the-cross` 2986533, `the-lord-is-my-salvation` 7063694, `you-made-us-your-own` 5605079.
- Writer credits that differ on SongSelect, for reference only (the CCLI number is right in each case): `i-will-trust-my-savior-jesus` also credits Jaywan Maxwell and Lucy Ann Bennett (Teddy decided on 18 Nov 2026 to leave the catalog writers as they are); `boldly-i-approach-the-art-of-celebration` credits "Rend Collective"; `i-have-decided-to-follow-jesus` credits "Unknown."
