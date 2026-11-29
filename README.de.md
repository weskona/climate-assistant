# Heat Assistant (Deutsch)

Home-Assistant-Integration mit eigenem Seitenleisten-Panel zur zentralen Steuerung von
Heizkörperthermostaten (TRV), Klimaanlagen und beliebigen `climate`-Entitäten.
Die Oberfläche folgt der in Home Assistant eingestellten Sprache.

## Funktionen
- Panel mit allen Geräten: Solltemperatur per +/-, Betriebsart, Presets
- Sammelaktionen: Profile **Komfort / Eco / Abwesend**, alle aus, alle heizen
- Konfiguration direkt im Panel (Zahnrad, nur Administratoren) oder über den Integrationsdialog
- Dienste `heat_assistant.set_temperature`, `set_hvac_mode`, `apply_profile` für Automationen

## Installation (HACS)
1. HACS → Benutzerdefinierte Repositories → Repository als *Integration* hinzufügen
2. „Heat Assistant“ installieren, Home Assistant neu starten
3. Einstellungen → Geräte & Dienste → Integration hinzufügen → **Heat Assistant**

Siehe auch [README.md](README.md) und [CHANGELOG.md](CHANGELOG.md).
