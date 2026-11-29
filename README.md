# Heat Assistant

Home Assistant integration with its own sidebar panel for central control of radiator
thermostats (TRVs), air conditioners and any other `climate` entity.
The UI follows your Home Assistant language (English and German). [Deutsche Anleitung](README.de.md)

## Features
- Panel with all devices at a glance: target temperature via +/-, HVAC mode, presets
- Bulk actions: **Comfort / Eco / Away** profiles, all off, all heat
- Configurable directly in the panel (gear icon, administrators only) or via the integration dialog
- Services `heat_assistant.set_temperature`, `set_hvac_mode`, `apply_profile` for automations

## Installation (HACS)
1. HACS → Custom repositories → add this repository as *Integration*
2. Install "Heat Assistant" and restart Home Assistant
3. Settings → Devices & services → Add integration → **Heat Assistant**

Manual: copy `custom_components/heat_assistant` to `<config>/custom_components/`.

## Example
```yaml
action: heat_assistant.apply_profile
data:
  profile: away
```

## Releases
Bump `version` in `manifest.json` and `VERSION` in `const.py`, and add a `## [x.y.z] - date`
section to [CHANGELOG.md](CHANGELOG.md). When the pull request is merged and CI is green,
a tag `vx.y.z` and a GitHub release (with the changelog section as notes) are created automatically.

## Credits
The panel design is inspired by [glow-dashboard](https://github.com/deepblue120/glow-dashboard). The bundled font [Outfit](https://github.com/Outfitio/Outfit-Fonts) is licensed under the SIL Open Font License 1.1 (see `custom_components/heat_assistant/frontend/fonts/OFL.txt`).
