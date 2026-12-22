# Heizung und Therme

Einstellungen: **Einstellungen → Wärmeerzeuger**. Die Zentralheizung wird nur gelesen (an der Therme wird nichts geschaltet), außer du übernimmst selbst eine Empfehlung.

Wähle die Entitäten deiner Therme: Außentemperatur, Vorlauf, Rücklauf, Gaszähler (oder Impulssensor), Warmwasser-Temperatur und, falls vorhanden, den Zustand der Therme.

## Betriebsart ohne Zustandssensor
Hat die Therme keine „Zustand“-Entität, kann Climate Assistant die Betriebsart selbst ableiten. Wähle **Leistungsaufnahme der Therme (W)** (ein Sensor in W oder kW). Ohne Zustandssensor erkennt er dann:

- **Standby:** Leistung unter dem Grenzwert (Vorgabe 30 W).
- **Warmwasser:** Die Therme arbeitet und der Rücklauf liegt mindestens 3 K über dem Vorlauf, oder die Warmwasser-Temperatur steigt um mindestens 1,5 K je 10 Minuten.
- **Heizen:** Die Therme arbeitet und es gibt kein Warmwasser-Zeichen.

Alle drei Grenzwerte sind einstellbar. Die Heizungsseite kennzeichnet die Betriebsart mit „aus Messwerten“. Ein gewählter Zustandssensor hat immer Vorrang. Kurze Leistungsspitzen (z. B. einer Kondensatpumpe) über dem Grenzwert können im Standby kurz „Heizen“ anzeigen.
