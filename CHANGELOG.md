# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- GitHub Actions: CI (tests, hassfest, HACS validation) on every pull request, and an
  automatic tag and GitHub release on `main` once CI is green and the version is new.

### Changed
- New panel design inspired by [glow-dashboard](https://github.com/deepblue120/glow-dashboard):
  dark card layout, large current temperature, heating/cooling accent colours.
- The panel uses the Outfit font (SIL Open Font License 1.1), bundled locally in
  `frontend/fonts/` together with its license; no external font requests are made.
- All code, documentation and the changelog are in English; German is provided as a
  translation and is selected automatically according to the Home Assistant language.

## [0.2.0] - 2026-11-29

### Added
- Configuration directly in the panel (gear icon, administrators only): device selection with
  filter and profile temperatures can be changed without the integration settings dialog.
- WebSocket command `heat_assistant/set_config` (administrators only).

### Changed
- Option changes no longer reload the integration; they apply immediately.
- The sidebar panel is now named "Heat Assistant".

## [0.1.0] - 2026-11-29

### Added
- Initial release of the `heat_assistant` Home Assistant integration (HACS compatible).
- Config flow and options flow to select the `climate` entities to control
  (TRVs, air conditioners, ...) and the profile temperatures.
- Sidebar panel without a build step: current/target temperature per device, +/- control,
  HVAC mode, presets, heating activity and the more-info dialog.
- Bulk actions in the panel: Comfort/Eco/Away profiles, "All off" and "All heat".
- Services `heat_assistant.set_temperature`, `heat_assistant.set_hvac_mode` and
  `heat_assistant.apply_profile` (managed devices only, temperature is clamped to the
  device's `min_temp`/`max_temp`).
- WebSocket command `heat_assistant/get_config` for the panel.
- English and German translations.

[Unreleased]: https://github.com/weskona/heat-assistant/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/weskona/heat-assistant/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/weskona/heat-assistant/releases/tag/v0.1.0
