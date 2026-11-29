# Heat Assistant

Home-Assistant-Integration mit eigenem Seitenleisten-Panel zur zentralen Steuerung von
Heizkörperthermostaten (TRV), Klimaanlagen und beliebigen anderen `climate`-Entitäten.

## Funktionen
- Panel „Heat Assistant“: alle Geräte auf einen Blick, Solltemperatur per +/−, Betriebsart, Presets
- Sammelaktionen: Profile **Komfort / Eco / Abwesend**, alle aus, alle heizen
- Dienste `heat_assistant.set_temperature`, `set_hvac_mode`, `apply_profile` für Automationen
- Konfiguration komplett über die UI – auch direkt im Panel (Zahnrad, nur Administratoren)

## Installation (HACS)
1. HACS → Benutzerdefinierte Repositories → dieses Repository als *Integration* hinzufügen
2. „Heat Assistant“ installieren, Home Assistant neu starten
3. Einstellungen → Geräte & Dienste → Integration hinzufügen → **Heat Assistant**

Manuell: `custom_components/heat_assistant` nach `<config>/custom_components/` kopieren.

## Beispiel
```yaml
action: heat_assistant.apply_profile
data:
  profile: away
```

Änderungen siehe [CHANGELOG.md](CHANGELOG.md).
