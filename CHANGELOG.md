# Changelog

## Unreleased

- Docs pages draw stories inline instead of in an iframe. Set
  `parameters.docs.story.inline` to `false` to go back.

## 0.2.0

- Forked from `@fridgedoor/storybook-effect-ui` 0.1.1 as
  `@makhbeth/storybook-effect-ui`.
- Added `caseStory`, which makes a story from a `Case`: the component starts
  from the case's Model, receives its messages and gets its Layer.
- Removed presets, `globalArgs`, the wrapper's data attributes and `fromCase`.

## 0.1.1

- Published from GitHub Actions with npm trusted publishing and a provenance
  attestation. No code changes.

## 0.1.0

- Initial release of the Storybook 11 framework for Effect UI. Use the Vite
  builder to render HTML and headless components with schema-derived Controls,
  story presets and component events in the Actions panel.
