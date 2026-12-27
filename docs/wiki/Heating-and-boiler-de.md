# Heizung und Therme

Einstellungen: **Einstellungen → Wärmeerzeuger**. Die Zentralheizung wird nur gelesen (an der Therme wird nichts geschaltet), außer du übernimmst selbst eine Empfehlung.

Wähle die Entitäten deiner Therme: Außentemperatur, Vorlauf, Rücklauf, Gaszähler (oder Impulssensor), Warmwasser-Temperatur und, falls vorhanden, den Zustand der Therme.

## Betriebsart ohne Zustandssensor
Hat die Therme keine „Zustand“-Entität, kann Climate Assistant die Betriebsart selbst ableiten. Wähle **Leistungsaufnahme der Therme (W)** (ein Sensor in W oder kW). Ohne Zustandssensor erkennt er dann:

- **Standby:** Leistung unter dem Grenzwert (Vorgabe 30 W).
- **Warmwasser:** Die Therme arbeitet und der Rücklauf liegt mindestens 3 K über dem Vorlauf, oder die Warmwasser-Temperatur steigt um mindestens 1,5 K je 10 Minuten.
- **Heizen:** Die Therme arbeitet und es gibt kein Warmwasser-Zeichen.

Alle drei Grenzwerte sind einstellbar. Die Heizungsseite kennzeichnet die Betriebsart mit „aus Messwerten“. Ein gewählter Zustandssensor hat immer Vorrang. Kurze Leistungsspitzen (z. B. einer Kondensatpumpe) über dem Grenzwert können im Standby kurz „Heizen“ anzeigen.

## Verlauf aus dem Recorder
Climate Assistant zählt nur, seit er läuft. **Einstellungen → Wärmeerzeuger → Gaszähler → Verlauf aus dem Recorder berechnen** rechnet die Vergangenheit einmalig auf Wunsch nach: die letzten Tage (so weit der Recorder Zustände behält, meist etwa 10) genau im 5-Minuten-Raster, ältere Tage als Näherung aus den Stundenmittelwerten der Langzeitstatistik (nicht mit einem Zustandssensor der Therme). Tage, die selbst gemessen wurden, werden nie überschrieben. Nötig sind der Gaszähler (kein Impulssensor) und ein Leistungs- oder Zustandssensor; die Sensoren dürfen im Recorder nicht ausgeschlossen sein.

## Räume unter dem Dach (Gauben)
In der Heizlast eines Raums (Einstellungen → Wärmeerzeuger → Heizlast) setzt du den Haken **Raum unter dem Dach / mit Gauben**. Danach erscheinen zwei Felder: die **Dachfläche über dem Raum** (die schräge Fläche ersetzt die Raumgröße als Deckenfläche; als Decke „gedämmtes Dach“ wählen) und die **Gaubenwände** (Wangen und Front ohne die Fenster; sie zählen zur Außenwand). Als Raumhöhe die mittlere Höhe eintragen (Volumen geteilt durch Grundfläche). Ohne Haken wird wie bisher gerechnet. Ein Wert aus einem Heizlastbericht bei „Heizlast aus Heizlastbericht“ ersetzt die ganze Rechnung.
