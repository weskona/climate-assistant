# Climate Assistant (Deutsch)

Home-Assistant-Integration mit eigenem Seitenleisten-Panel zur zentralen Steuerung von
Heizkörperthermostaten (TRV), Klimaanlagen und beliebigen `climate`-Entitäten.
Die Oberfläche folgt der in Home Assistant eingestellten Sprache.

## Funktionen
- Panel mit allen Geräten: Solltemperatur per +/-, Betriebsart, Presets
- Sammelaktionen: Profile **Komfort / Eco / Abwesend**, alle aus, alle heizen
- **Heizpläne:** Wochen-Zeitfenster; Zieltemperatur innerhalb, Absenktemperatur außerhalb, optional mit Vorheizen
- **Urlaubsmodus:** alle Geräte halten die Absenktemperatur
- **Temperaturen:** Zieltemperatur, Absenktemperatur und Temperatur bei offenem Fenster (leer = Gerät aus), global und pro Gerät einstellbar
- **Fensterkontakte:** ein oder mehrere Kontakte je Thermostat; Fenster auf → Thermostat aus,
  Fenster zu → vorheriger Zustand (mit einstellbaren Verzögerungen)
- **Neustartfest:** Nach jedem Neustart von Home Assistant werden die Fensterkontakte geprüft
- **Externer Temperatursensor:** Regelung nach einem Raumsensor statt dem Thermometer des Thermostats
- **Ventilposition:** je Gerät angezeigt (aus den Attributen des Thermostats oder einem optionalen Sensor)
- **Protokoll:** alles, was passiert, filterbar nach Gerät, Kategorie und Text
- Konfiguration direkt im Panel (Zahnrad, nur Administratoren)
- Dienste `heat_assistant.set_temperature`, `set_hvac_mode`, `apply_profile` für Automationen

## Protokoll
- **Panel → Listen-Symbol (oben rechts):** jede Entscheidung mit Zeit, Gerät, Kategorie und Klartext, filterbar nach
  Gerät, Kategorie (Fenster, Ventil, Heizplan, Änderungen, Befehle, System, Fehler) und Freitext.
  Die letzten 300 Einträge bleiben nach einem Neustart erhalten.
- **Home-Assistant-Log:** alle Einträge auf `info`-Ebene; mehr Details mit `logger:` →
  `custom_components.heat_assistant: debug`.
- **Ereignis `heat_assistant_event`** für Automationen und das Logbuch.

## Installation (HACS)
1. HACS → Benutzerdefinierte Repositories → Repository als *Integration* hinzufügen
2. „Climate Assistant“ installieren, Home Assistant neu starten
3. Einstellungen → Geräte & Dienste → Integration hinzufügen → **Climate Assistant**

Siehe auch [README.md](README.md) und [CHANGELOG.md](CHANGELOG.md).

Hinweis: Das Projekt heißt Climate Assistant. Der interne Name der Integration bleibt aus Kompatibilitätsgründen `heat_assistant` (Ordner, Dienste, Ereignis, Panel-URL).
