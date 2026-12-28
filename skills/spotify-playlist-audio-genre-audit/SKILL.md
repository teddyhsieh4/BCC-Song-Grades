---
name: Spotify Playlist Audio & Genre Audit
description: Use this when auditing the musical genre breadth, tempo clustering, acoustic texture, and artist concentration of a public Spotify playlist using 30-second audio previews and local librosa analysis.
metadata:
  version: "1.4"
---

# Spotify Playlist Audio & Genre Audit

Audit the musical range, tempo clustering, acoustic texture, and artist concentration of any public Spotify playlist using its exact 30-second audio previews and local Python audio analysis.

This skill is tool-agnostic. Any coding assistant that can run bash and Python can follow it. Work only from public playlist pages, public preview URLs, and local analysis. Do not require a Spotify developer app, a user login, or a paid API key.

## Inputs

- `playlist_url`: A public Spotify playlist URL (`https://open.spotify.com/playlist/<id>`).
- `work_dir`: A durable working folder (avoid `build`, `dist`, `out`, `target`, or dot-folders), e.g., `./spotify-genre-audit`.
- Optional: a local catalog or usage-count JSON file (such as `songs.json` and `data/setlists.json`) to weight results by how often each track is played.

Parse the playlist id from `playlist_url`. Create `work_dir` if it does not exist. Keep every cache, download, and report file inside `work_dir`.

## Steps

### 1. Extract the full track list (including playlists >100 tracks)

- Fetch the public embed page `https://open.spotify.com/embed/playlist/<id>` and parse `__NEXT_DATA__`.
- Do not treat the embed `trackList` length as the playlist length. The embed caps at 100 tracks, can stop earlier, and does not include a reliable total.
- Read the anonymous `accessToken` from the embed page's session payload. Request the full playlist from Spotify's public playlist endpoint (`https://spclient.wg.spotify.com/playlist/v2/playlist/<id>` with that bearer token). Use the returned `length` and item URI list as the true playlist size and order.
- If the playlist endpoint fails, retry with backoff. If it still fails, do not call the embed list complete. Report the missing total and stop short of claiming full coverage.
- Keep only music tracks (`spotify:track:<id>`). Skip episodes, local files, and any other non-track URI. Record each skipped item with its URI and type. Do not fetch a track embed for those items, and do not retry them as failed tracks.
- The playlist embed items include title, artist credit as a `subtitle` string, duration, and `audioPreview.url`. They do not include a per-artist list or a release date.
- For every music-track URI on the live playlist, fetch its individual track embed page `https://open.spotify.com/embed/track/<track_id>` (rate-limited politely, caching HTML/JSON per track ID) to get exact title, artist list, duration, release date, and `audioPreview.url`. Reuse cached title, artist list, duration, and release date when those fields are complete. On every run, refresh `audioPreview.url` from the live playlist embed when that track is present there, and otherwise re-fetch the track embed. Do not keep a cached preview URL after the live page shows a different URL or a newly available preview.
- Save `playlist_tracks.json` in `work_dir` from the live playlist order. Keep tracks that left the playlist out of the audit set. Cached preview and feature files may stay on disk.

Record at least these fields per track: `track_id`, `title`, `artists`, `duration_ms`, `release_date`, `audio_preview_url`, and playlist position. Keep the original credited artist list from the track embed; do not collapse featured artists at this stage.

If a track-embed fetch fails, retry with backoff, then mark the track as incomplete and continue. On the next run, retry every incomplete track. Do not invent titles, artists, durations, or preview URLs. Do not treat a skipped non-track item as an incomplete track.

### 2. Download 30-second audio previews (cached)

- Download each track's Spotify `audioPreview.url` into `<work_dir>/spotify_previews/<track_id>.mp3`. Skip a track only when that file already exists, is non-empty, can be decoded as audio, and was downloaded from the current preview URL. Delete and re-download an empty or undecodable file, and replace the file when the live preview URL changed. If a later run finds a Spotify preview for a track that previously used an iTunes fallback, download the Spotify preview and use that file from then on.
- If the live Spotify preview URL is gone, or the replacement download fails, do not keep using the old Spotify `.mp3`. Treat that track as missing a Spotify preview on this run.
- Fallback only for tracks missing a Spotify preview: query the public iTunes Search API (`https://itunes.apple.com/search?term=<title+artist>&entity=song&limit=5`), verify artist and track duration before accepting, and save the `.m4a` preview into `<work_dir>/previews/`. Apply the same empty-file and decode check before reusing an iTunes preview.

Accept an iTunes fallback only when the credited artist matches and the listed duration is within a few seconds of the Spotify duration. If several candidates remain, leave the track unmatched rather than guessing.

Rate-limit downloads politely. Keep a small log of tracks with no usable preview.

### 3. Run local acoustic analysis (`librosa`)

- Use a reusable Python venv (e.g., `<work_dir>/.venv` with `librosa`, `numpy`, `scipy`, `matplotlib`, and `ffmpeg` available on PATH).
- Load any existing `audio_features.json`. Reuse a cached result only when it holds successful measurements for that track and the cached preview source, preview URL, and file identity still match the preview selected on this run. Re-analyze tracks with a missing result, a recorded decode failure, a replaced preview file, or a switch from an iTunes fallback to a Spotify preview.
- For each preview, compute:
  - **Raw BPM** (`librosa.beat.beat_track`) and **half-time-corrected BPM** (flagging double-time locks, e.g., halving readings above 110 BPM when the genre's pulse is predominantly slow/mid-tempo, and clearly labeling corrected tempos as estimates).
  - **Percussive energy share** via Harmonic-Percussive Source Separation (`librosa.effects.hpss`): ratio of percussive RMS energy to total energy (lower = acoustic/piano/choral; higher = drum-driven band).
  - **Loudness variation (dB)**: standard deviation of frame-level RMS in dB (lower = compressed/even wall-of-sound; higher = wide dynamic contrast).
  - **Spectral centroid (Hz)**: median brightness (electric sheen vs. warm acoustic).
  - Optional: **major vs. minor mode / key estimate** via `librosa.feature.chroma_cqt` Krumhansl-Schmuckler template matching (reporting a confidence margin so ambiguous/modal tracks are flagged honestly).
- Save `audio_features.json`.

Analyze only the preview selected on this run: the current Spotify `.mp3` when that download matches the live preview URL, otherwise the iTunes `.m4a` fallback. Do not analyze a leftover Spotify file after the live preview URL disappeared or a replacement download failed. Store the preview source, preview URL, and file identity next to the measured features. If a file cannot be decoded, delete it, try one fresh download, and record the failure only if the retry also fails.

Treat every BPM as an estimate from a 30-second clip. Keep the raw reading even when you also store a half-time-corrected value.

### 4. Classify style, concentration, and optional usage weighting

- Group main credited artists (merging obvious label/collective variants) and compute top-10 artist share of tracks (and share of weighted plays if a usage dataset was provided).
- Assign clear, plain-language musical style/subgenre labels from artist/recording knowledge informed by the measured audio features, and state explicitly which findings come from measured audio vs. style judgment.
- If a catalog/usage JSON is provided, fuzzy-match normalized titles, hand-check ambiguous matches (different songs with similar titles), and report both unweighted (track share) and weighted (play-count share) numbers.

Join usage data on a stable id when one exists. Title-only matches need a human check when two songs share a similar name.

Do not treat a style label as a measured fact. Measured findings are BPM, percussive share, loudness variation, spectral centroid, and optional key/mode. Style and subgenre are judgments informed by those measurements plus artist and recording knowledge.

### 5. Output deliverables

- Save `genre_audit.csv`, `genre_audit.json`, and a summary chart `genre_audit.png` (style breakdown bar chart, tempo distribution histogram, percussive-share vs. loudness-variation scatter plot with outlier labels).
- Report exact verified counts (total tracks, previews analyzed, unmatched tracks, missing styles/genres, artist concentration, tempo/texture clusters, and notable outliers) plus honest caveats (playlist coverage, 30-second preview limits, estimated BPMs).

Write the summary in plain language. Include:

- Total items on the live playlist, music tracks kept, and non-track items skipped
- Tracks with a Spotify preview, iTunes fallback preview, or no preview
- Tracks successfully analyzed
- Unmatched catalog titles, if a usage file was provided
- Tracks with no style label
- Top-10 artist share, unweighted and (when available) weighted
- Tempo clusters and texture clusters
- Notable outliers, named by title and artist

Caveats to state every time:

- The audit covers the public playlist as fetched, including any embed or pagination limits that remained after retries.
- Features come from a 30-second preview, which may miss a later key change, breakdown, or tempo shift.
- BPM, half-time correction, and key/mode are estimates.
- Style labels are judgments, separate from the measured audio features.

## Repeat runs

Reuse `work_dir`. Re-fetch the live playlist length and URI list on every run. Update `playlist_tracks.json` to the live order and metadata. Reuse cached title, artist, duration, and release date for complete tracks, but refresh every live preview URL before downloading or analyzing. Fetch a full track embed for new or incomplete music tracks, and re-fetch a track embed when the playlist embed does not carry that track's current preview URL. Drop removed tracks from the audit set. Skip non-track items again without treating them as failures. Download missing or invalid previews, replace a preview file when its URL changed, and switch a track to its Spotify preview when one is now available. If the live Spotify preview disappeared or the replacement download failed, stop using the old Spotify file and fall back or mark the track missing. Re-analyze any track whose selected preview source, URL, or file changed, even if an older successful measurement is cached. Then rebuild the CSV, JSON, chart, and summary from the live playlist, not from an older cached track list.
