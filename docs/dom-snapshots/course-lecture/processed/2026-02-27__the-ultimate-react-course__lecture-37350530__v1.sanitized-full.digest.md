# Sanitized-Full Digest (v1)

## Purpose
Comprehensive, privacy-sanitized baseline for AI collaboration from a **single observed state**.

## Source
- Raw HTML: `../raw/2026-02-27__the-ultimate-react-course__lecture-37350530__v1.html`
- Raw metadata: `../raw/2026-02-27__the-ultimate-react-course__lecture-37350530__v1.meta.json`

## Guarantees
- Preserves broad page structure and semantic DOM landmarks.
- Redacts inline script bodies and obvious sensitive values.
- Does **not** infer additional app states/pages.

## Known landmarks present
- Route/module shell: `data-module-id="course-taking"`
- Course header title: `data-purpose="course-header-title"`
- Main lecture viewer: `data-purpose="curriculum-item-viewer-content"`
- Curriculum shell: `data-purpose="curriculum-section-container"`
- Current lecture marker: `li[aria-current="true"]`

## Collaboration usage
- Use this file first for architecture and selector ideation.
- Use raw snapshot only when script/state internals are strictly required.
