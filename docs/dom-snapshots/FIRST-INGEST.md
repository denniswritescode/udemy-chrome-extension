# First Ingest (Clipboard)

1. Open the HTML file in `course-lecture/raw/` created for today.
2. Replace the placeholder comment with your full clipboard HTML content.
3. Open the matching `.meta.json` and update:
   - `basename`
   - `capturedAt`
   - `source.path`
   - `environment.runtime`
4. Save both files.
5. Optional sanity check: verify the HTML file starts with `<!doctype html>` or `<html`.
6. Commit as a raw artifact; do not edit this raw snapshot afterward.

After this, create a reduced/cleaned version in `course-lecture/processed/`.
