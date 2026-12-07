# Grade reports

Published write-ups live here as `reports/<song-id>.md`. The filename is the song `id` from `songs.json`, not the title.

Use `TEMPLATE.md` for every new report. Same headings, in the same order. Add Alternative song suggestions only on a Weak or Avoid report, and omit that heading on every other label.

Do not commit full copyrighted lyrics. Quote only the lines the grade needs.

Do not put a Status line in the report. Publication is not a sentence in the write-up. A grade is published when this file is on the site and the catalog row is `graded`. Until then the song page does not show a report. A chord sheet on file is not required for approval.

`reports/*.md` stays ignored so unpublished drafts are not committed by accident. Exceptions: `README.md`, `TEMPLATE.md`, and published grades.

Every published report in this folder has a matching `songs.json` row marked `graded`. `TEMPLATE.md` sets the heading order for new reports. `build-my-life.md` (published Avoid) is the worked example for Alternative song suggestions.
