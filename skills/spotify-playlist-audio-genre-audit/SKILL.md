---
name: Spotify Playlist Audio & Genre Audit
description: Use this when auditing the musical genre breadth, tempo clustering, acoustic texture, and artist concentration of a public Spotify playlist using 30-second audio previews and local librosa analysis.
metadata:
  version: "1.0"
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
- If the playlist has 100 or fewer tracks, the embed JSON already contains the track list and `audioPreview.url` for each track.
- If the playlist has more than 100 tracks (the embed caps at 100):
  - Read the anonymous `accessToken` from the embed page's session payload and request the full playlist track URIs from Spotify's public playlist endpoint.
  - For any track beyond the first 100, fetch its individual track embed page `https://open.spotify.com/embed/track/<track_id>` (rate-limited politely, caching HTML/JSON per track ID) to get exact title, artist(s), duration, release date, and `audioPreview.url`.
- Save `playlist_tracks.json` in `work_dir`. On repeat runs, diff against the cached `playlist_tracks.json` so you only fetch newly added tracks.

Record at least these fields per track: `track_id`, `title`, `artists`, `duration_ms`, `release_date`, `audio_preview_url`, and playlist position. Keep the original credited artist list; do not collapse featured artists at this stage.

If a fetch fails, retry with backoff, then mark the track as incomplete and continue. Do not invent titles, artists, durations, or preview URLs.

### 2. Download 30-second audio previews (cached)

- Download each track's Spotify `audioPreview.url` into `<work_dir>/spotify_previews/<track_id>.mp3`. Skip any track whose file already exists.
- Fallback only for tracks missing a Spotify preview: query the public iTunes Search API (`https://itunes.apple.com/search?term=<title+artist>&entity=song&limit=5`), verify artist and track duration before accepting, and save the `.m4a` preview into `<work_dir>/previews/`.

Accept an iTunes fallback only when the credited artist matches and the listed duration is within a few seconds of the Spotify duration. If several candidates remain, leave the track unmatched rather than guessing.

Rate-limit downloads politely. Keep a small log of tracks with no usable preview.

### 3. Run local acoustic analysis (`librosa`)

- Use a reusable Python venv (e.g., `<work_dir>/.venv` with `librosa`, `numpy`, `scipy`, `matplotlib`, and `ffmpeg` available on PATH).
- Load any existing `audio_features.json` and analyze only uncached tracks.
- For each preview, compute:
  - **Raw BPM** (`librosa.beat.beat_track`) and **half-time-corrected BPM** (flagging double-time locks, e.g., halving readings above 110 BPM when the genre's pulse is predominantly slow/mid-tempo, and clearly labeling corrected tempos as estimates).
  - **Percussive energy share** via Harmonic-Percussive Source Separation (`librosa.effects.hpss`): ratio of percussive RMS energy to total energy (lower = acoustic/piano/choral; higher = drum-driven band).
  - **Loudness variation (dB)**: standard deviation of frame-level RMS in dB (lower = compressed/even wall-of-sound; higher = wide dynamic contrast).
  - **Spectral centroid (Hz)**: median brightness (electric sheen vs. warm acoustic).
  - Optional: **major vs. minor mode / key estimate** via `librosa.feature.chroma_cqt` Krumhansl-Schmuckler template matching (reporting a confidence margin so ambiguous/modal tracks are flagged honestly).
- Save `audio_features.json`.

Analyze the preview file that was actually downloaded (Spotify `.mp3` first, iTunes `.m4a` only as fallback). Store the source of each preview next to the measured features. If a file cannot be decoded, record the failure and continue.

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

- Total tracks on the playlist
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

Reuse `work_dir`. Diff the live playlist against `playlist_tracks.json`, download only new previews, analyze only uncached tracks, then rebuild the CSV, JSON, chart, and summary from the full cached set.
