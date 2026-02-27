# Processed DOM Digest (v1)

Source raw snapshot:
- `../raw/2026-02-27__the-ultimate-react-course__lecture-37350530__v1.html`

## Purpose
This digest captures stable anchors from the full-page raw dump so AI assistants can reason about selectors without loading a 9k+ line HTML file.

## Route & SPA signals
- `data-module-id="course-taking"` on root app loader.
- `data-module-args` includes `initialCurriculumItemType` and `initialCurriculumItemId`.
- `<base href="/course/the-ultimate-react-course/learn/">` confirms course-taking route family.
- In raw script state, `third_party_location` resolves to `/course/the-ultimate-react-course/learn/lecture/37350530`.

## Stable selector candidates (preferred)
- Header title: `[data-purpose="course-header-title"]`
- Main lecture viewer: `[data-purpose="curriculum-item-viewer-content"]`
- Curriculum container: `[data-purpose="curriculum-section-container"]`
- Current lecture marker: `li[aria-current="true"]`
- Lecture title text: `[data-purpose="item-title"]`
- Video controls:
  - `[data-purpose="video-control-bar"]`
  - `[data-purpose="video-progress-bar"]`
  - `[data-purpose="playback-rate-button"]`
  - `[data-purpose="transcript-toggle"]`
  - `[data-purpose="captions-dropdown-button"]`
  - `[data-purpose="settings-button"]`

## Fragile selectors (avoid)
- Exact generated class names such as:
  - `curriculum-item-link--is-current--2mKk4`
  - `header--course-title--wcu2l`
  - `section--section-heading--gDf8W`

## Privacy & redaction findings from raw
Raw HTML includes sensitive user/session data in inline scripts (`window.UD.me`, `window.UD.request`, IP/email, encrypted identifiers).

Actions taken in processed artifacts:
- No `window.UD.*` payloads copied into processed fixture.
- No direct user identifiers copied.
- Kept only structural DOM landmarks and semantic attributes.

## Suggested usage with AI assistants
- Provide this digest first for most feature discussions.
- Pull the raw snapshot only when debugging edge cases or hidden state.
- When Udemy UI shifts, add `v2` with the same digest format for easy diffs.
