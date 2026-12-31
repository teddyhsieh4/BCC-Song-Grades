# BCC Musical Range data

Data as of December 28, 2026. This folder holds the data behind [BCC Musical Range](../../musical-range.html), a page that is still in progress. The figures describe what Berean Community Church has sung. The song grades assess lyrics only.

The catalog snapshot is commit [e0661e6](https://github.com/teddyhsieh4/BCC-Song-Grades/commit/e0661e6): 229 songs, 525 services, and 2,495 times sung. The services run from February 4, 2018 through December 27, 2026, and include Christmas, Easter, Good Friday, Praise and Prayer, retreats, and New Year's Eve. Each song counts once per service day, as recorded in [data/setlists.json](../setlists.json). In these files, `uses` and `timesLogged` both mean the number of times a song was sung.

On December 31, 2026 the grades of several songs changed. *Firm Foundation*, *Matthew 11 (Come Unto Me)*, *King of Glory*, and *How Great Is Our God* moved to Weak, and *You Are Holy (Prince of Peace)* moved from Strong to Acceptable with notes. The grade columns and the grade breakdowns in these files, and the style-by-grade and meter-by-grade charts on the page, now follow the catalog.

On December 29, 2026 we corrected one song after the snapshot. Our *Great Are You Lord* is the Steve and Vikki Cook song (CCLI 26863), and the files had described the All Sons & Daughters song of the same title. The meter and posture files and the page now use the right song. Its meter is `Unverified` until someone records it. The style files still leave it unmatched, though playlist track 79, a Maranatha! medley, appears to include it.

## Files

| Files | Contents |
|---|---|
| `genre_audit.json`, `genre_audit.csv` | One row for each of the 169 playlist tracks: artist, matching catalog song, Apple/iTunes genre, and style label. |
| `genre_slices.json` | Summary figures for style by year, variety within a service, and style by theology grade. |
| `genre_slices.csv` | The same 169 playlist tracks, with artist group, catalog grade, and whether each row counts toward times sung. |
| `posture_audit.json`, `posture_audit.csv` | Main and secondary lyrical postures for all 229 catalog songs, with the path to each published grade report. The JSON also has totals, yearly trends, and service coverage. |
| `meter_audit.json`, `meter_audit.csv` | Time signature for all 229 catalog songs, with the source, matching status, and confidence. The JSON also has totals, yearly trends, and meter by grade. |

Join playlist tracks across `genre_audit` and `genre_slices` by `position`. Join songs to [songs.json](../../songs.json) by `catalogId` for playlist files and by `id` for posture and meter files. Fields ending in `pct` or `Pct` are percentages from 0 to 100.

## Sources and method

### Style

The recordings come from our playlist "BCC Worship". Of its 169 tracks, 166 match 164 catalog songs. We sang those songs 2,281 of the 2,495 times (91.4%). Three playlist tracks are not matched to a catalog song. Style figures describe the playlist recordings.

*Before the Throne of God Above* and *And Can It Be* each appear twice on the playlist. Both recordings count in track totals. For figures weighted by times sung, we used the earlier playlist position once. In `genre_audit`, both duplicate rows carry the song's full `timesLogged`, so count each `catalogId` only once when summing that file. In `genre_slices.csv`, the later duplicate and the unmatched tracks have `timesLogged` of 0.

We assigned each style label by judging the artist and the recording. The four labels are modern hymnody, modern CCM, 1970s–90s praise choruses (`Classic praise chorus`), and acoustic or piano-led recordings (`Acoustic / intimate`). Apple/iTunes genres are stored for reference and did not determine these labels. Artist groups use the first-listed artist and combine related names such as Sovereign Grace Music, SGLA, and Bob Kauflin.

The service figures in `slice2_within_sunday` include 507 services with at least three playlist songs.

### Meter

Meter comes from published charts, mostly PraiseCharts matched by CCLI number. Where charts disagreed or PraiseCharts had no match, we preferred the chart closest to our playlist recording. Other sources included Norton Hall Band, MultiTracks, SongSelect, publishers, and hymnals. We found a meter for 224 songs, which account for 99.4% of times sung. The other five songs are marked `Unverified` and remain in the totals.

### Lyrical posture

We read each song's published grade report and assigned one main posture, with secondary postures where the lyrics include another subject. The fields beginning with `touches_` include both main and secondary postures. Christmas, Passion, and Easter songs were classified by their main subject and also tagged with the season in `seasonal`.

## Limits

- The playlist covers 164 of the 229 catalog songs. Our Sunday arrangements may differ from these recordings, and our band usually plays the acoustic or piano-led recordings with the full band.
- Published charts for the same song sometimes give different meters. The `sourceNote` field records those differences.
- Style and posture labels are judgments. Another reviewer could group some songs differently.
- Similar patterns between musical style and theology grade show that the two occur together in our catalog. Every grade was assigned from the lyrics.
- These files and the page are a fixed snapshot. Refreshing them requires updating the data files and the prebuilt charts in `musical-range.html`.

This folder contains the derived results only. Copies of published charts are kept out of the repository.
