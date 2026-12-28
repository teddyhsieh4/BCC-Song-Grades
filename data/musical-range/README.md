# BCC Musical Range data

Data as of December 28, 2026. This folder holds the data behind [BCC Musical Range](../../musical-range.html), a page that is still in progress. The figures describe what Berean Community Church has sung. The song grades assess lyrics only.

The catalog snapshot is commit [e0661e6](https://github.com/teddyhsieh4/BCC-Song-Grades/commit/e0661e6): 229 songs, 525 services, and 2,495 times sung. The services run from February 4, 2018 through December 27, 2026, and include Christmas, Easter, Good Friday, Praise and Prayer, retreats, and New Year's Eve. Each song counts once per service day, as recorded in [data/setlists.json](../setlists.json). In these files, `uses` and `timesLogged` both mean the number of times a song was sung.

## Files

| Files | Contents |
|---|---|
| `genre_audit.json`, `genre_audit.csv` | One row for each of the 169 playlist tracks: artist, release year, matching catalog song, Apple/iTunes genre, style label, and audio measurements. |
| `genre_slices.json` | Summary figures for style by year, variety within a service, style by theology grade, and estimated major and minor keys. Also contains the key estimate for every playlist track. |
| `genre_slices.csv` | The same 169 playlist tracks, with artist group, catalog grade, estimated key and mode, and whether each row counts toward times sung. |
| `posture_audit.json`, `posture_audit.csv` | Main and secondary lyrical postures for all 229 catalog songs, with the path to each published grade report. The JSON also has totals, yearly trends, and service coverage. |
| `meter_audit.json`, `meter_audit.csv` | Time signature for all 229 catalog songs, with the source, matching status, and confidence. The JSON also has totals, yearly trends, and meter by grade. |

Join playlist tracks across `genre_audit` and `genre_slices` by `position`. Join songs to [songs.json](../../songs.json) by `catalogId` for playlist files and by `id` for posture and meter files. Fields ending in `pct` or `Pct` are percentages from 0 to 100.

## Sources and method

### Style, tempo, and key

The recordings come from the Spotify playlist [BCC Worship](https://open.spotify.com/playlist/3JTvysIQWrLUMXxfV8cfw1). Of its 169 tracks, 166 match 164 catalog songs. We sang those songs 2,281 of the 2,495 times (91.4%). Three playlist tracks have no catalog match. Style figures describe the playlist recordings.

*Before the Throne of God Above* and *And Can It Be* each appear twice on the playlist. Both recordings count in track totals. For figures weighted by times sung, we used the earlier playlist position once. In `genre_audit`, both duplicate rows carry the song's full `timesLogged`, so count each `catalogId` only once when summing that file. In `genre_slices.csv`, the later duplicate and the unmatched tracks have `timesLogged` of 0.

We assigned each style label by judging the artist and the recording. The four labels are modern hymnody, modern CCM, 1970s–90s praise choruses (`Classic praise chorus`), and acoustic or piano-led recordings (`Acoustic / intimate`). Apple/iTunes genres are stored for reference and did not determine these labels. Artist groups use the first-listed artist and combine related names such as Sovereign Grace Music, SGLA, and Bob Kauflin.

We analyzed a 30-second Spotify preview of each exact playlist recording with librosa. `tempoRawBpm` is the estimated tempo. `tempoFoldedBpm` halves readings above 110 BPM to reflect the slower pulse. The other audio fields measure loudness variation (`rmsStdDb`, `rmsP95MinusP10Db`, `crestDb`), the percussive share of the sound (`percussiveRatio`), brightness and noisiness (`spectralCentroidHz`, `spectralFlatness`), and note onsets per second (`onsetsPerSec`).

For key, we compared the preview's pitches with standard major and minor key profiles (Krumhansl-Kessler). An estimate is marked `ambiguous` when the best key and the best key in the opposite mode differ in correlation by less than 0.10. We checked the eight tracks estimated as minor against published chord charts and confirmed none of them as a minor-key recording. Those checks are in `slice4_mode` of `genre_slices.json`.

The service figures in `slice2_within_sunday` include 507 services with at least three playlist songs. Tempo spread is the fastest estimated tempo minus the slowest among the playlist songs in that service.

### Meter

Meter comes from published charts, mostly PraiseCharts matched by CCLI number. Where charts disagreed or PraiseCharts had no match, we preferred the chart closest to our playlist recording. Other sources included Norton Hall Band, MultiTracks, SongSelect, publishers, and hymnals. We found a meter for 225 songs, which account for 99.5% of times sung. The other four songs are marked `Unverified` and remain in the totals.

### Lyrical posture

We read each song's published grade report and assigned one main posture, with secondary postures where the lyrics include another subject. The fields beginning with `touches_` include both main and secondary postures. Christmas, Passion, and Easter songs were classified by their main subject and also tagged with the season in `seasonal`.

## Limits

- The playlist covers 164 of the 229 catalog songs. Our Sunday arrangements may differ from these recordings, and our band usually plays the acoustic or piano-led recordings with the full band.
- A 30-second preview can miss a later change in tempo, key, or instrumentation. Tempo detection can pick up double or half the pulse a musician would count, and key detection often confuses a major key with its relative minor.
- Published charts for the same song sometimes give different meters. The `sourceNote` field records those differences.
- Style and posture labels are judgments. Another reviewer could group some songs differently.
- Similar patterns between musical style and theology grade show that the two occur together in our catalog. Every grade was assigned from the lyrics.
- These files and the page are a fixed snapshot. Refreshing them requires updating the data files and the prebuilt charts in `musical-range.html`.

This folder contains the derived results only. Audio previews and copies of published charts are kept out of the repository.
