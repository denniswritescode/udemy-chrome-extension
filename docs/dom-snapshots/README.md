# DOM Snapshots

This folder stores HTML fixtures captured from Udemy pages to support collaboration with AI assistants and future selector/test hardening.

## Structure

- `course-lecture/raw/` — original captured HTML dumps (first import goes here, full page is acceptable).
- `course-lecture/processed/` — later-cleaned/reduced snapshots used for focused DOM analysis.
- `shared/` — metadata templates and shared conventions.

## Naming Convention

Use sortable, stable names:

`YYYY-MM-DD__course-slug__lecture-slug__vN.html`

Example:

`2026-02-27__js-course__intro-to-spa__v1.html`

Use the same basename for metadata:

`2026-02-27__js-course__intro-to-spa__v1.meta.json`

## First Import Workflow (Full Dump)

1. Put your full-page HTML dump in `course-lecture/raw/` using the naming convention.
2. Create a matching `.meta.json` file from `shared/snapshot.meta.template.json`.
3. Keep the raw file immutable; make any reductions in `course-lecture/processed/` as a new artifact.

## Guardrails

- Remove or redact personal/sensitive values before commit (emails, tokens, signed URLs, IDs not needed for DOM work).
- Prefer creating new versions (`v2`, `v3`) instead of overwriting old files.
- Keep notes in metadata so AI assistants can quickly understand context and DOM reliability.
