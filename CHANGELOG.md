# Changelog

Alle nennenswerten Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

Das Format basiert auf [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
und dieses Projekt hält sich an [Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

### Added
- Konfiguration direkt im Panel (Zahnrad-Symbol, nur für Administratoren): Geräteauswahl mit Filter
  und Profil-Temperaturen lassen sich ohne Umweg über die Integrationseinstellungen ändern.
- WebSocket-Befehl `heat_assistant/set_config` (nur Administratoren).

### Changed
- Änderungen an den Optionen laden die Integration nicht mehr neu; sie gelten sofort.

## [0.1.0] - 2026-11-29

### Added
- Erste Version der Home-Assistant-Integration `heat_assistant` (HACS-kompatibel).
- Config Flow und Options Flow zur Auswahl der zu steuernden `climate`-Entitäten
  (Thermostate/TRV, Klimaanlagen u. a.) sowie der Profil-Temperaturen.
- Seitenleisten-Panel „Heat Assistant“ ohne Build-Schritt: Ist-/Solltemperatur je Gerät,
  Temperatur per +/−, Betriebsart, Voreinstellungen (Presets), Heizaktivität und More-Info-Dialog.
- Sammelaktionen im Panel: Profile Komfort/Eco/Abwesend sowie „Alle aus“ / „Alle heizen“.
- Dienste `heat_assistant.set_temperature`, `heat_assistant.set_hvac_mode`
  und `heat_assistant.apply_profile` (nur auf verwaltete Geräte, Temperatur wird auf
  `min_temp`/`max_temp` des Geräts begrenzt).
- WebSocket-Befehl `heat_assistant/get_config` für das Panel.
- Übersetzungen auf Deutsch und Englisch.

[Unreleased]: https://github.com/weskona/heat-assistant/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/weskona/heat-assistant/releases/tag/v0.1.0
