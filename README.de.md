<p align="center">
  <img src="https://raw.githubusercontent.com/weskona/climate-assistant/main/docs/logo.svg" alt="Climate Assistant" width="400">
</p>

<p align="center">
  <a href="https://hacs.xyz"><img alt="HACS Custom" src="https://img.shields.io/badge/HACS-Custom-orange"></a>
  <a href="https://www.home-assistant.io"><img alt="Home Assistant" src="https://img.shields.io/badge/Home%20Assistant-2024.11%2B-blue"></a>
  <a href="https://github.com/weskona/climate-assistant/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/weskona/climate-assistant"></a>
  <a href="https://github.com/weskona/climate-assistant/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/weskona/climate-assistant/ci.yml?branch=main&label=CI"></a>
  <a href="https://github.com/weskona/climate-assistant/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/weskona/climate-assistant/total"></a>
  <a href="https://github.com/weskona/climate-assistant/releases/latest"><img alt="Downloads of the latest release" src="https://img.shields.io/github/downloads/weskona/climate-assistant/latest/total"></a>
  <a href="https://github.com/weskona/climate-assistant/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/weskona/climate-assistant"></a>
  <a href="https://github.com/weskona/climate-assistant/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/weskona/climate-assistant"></a>
  <a href="https://github.com/weskona/climate-assistant/issues"><img alt="Issues" src="https://img.shields.io/github/issues/weskona/climate-assistant"></a>
  <a href="https://github.com/weskona/climate-assistant/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/github/license/weskona/climate-assistant"></a>
  <img alt="Languages" src="https://img.shields.io/badge/languages-DE%20%7C%20EN-blue">
  <img alt="Sidebar panel" src="https://img.shields.io/badge/sidebar%20panel-yes-8b5cf6">
</p>

# Climate Assistant (Deutsch)

Home-Assistant-Integration mit eigenem Seitenleisten-Panel zur zentralen Steuerung von
Heizkörperthermostaten (TRV), Klimaanlagen und beliebigen `climate`-Entitäten.
Die Oberfläche folgt der in Home Assistant eingestellten Sprache.

## Funktionen
- Panel mit allen Geräten: Solltemperatur per +/-, Betriebsart, Presets
- Sammelaktionen: Profile **Komfort / Eco / Abwesend**, alle aus, alle heizen
- **Zeitpläne (Heizung):** Wochen-Zeitfenster; Zieltemperatur innerhalb, Absenktemperatur außerhalb, optional mit Vorheizen
  (Zuordnung im Plan-Editor oder je Gerät; mehrere Pläne pro Gerät möglich)
- **Urlaubsmodus:** alle Geräte halten die Absenktemperatur
- **Sommermodus:** alles pausieren und alle Thermostate ausschalten, gesteuert über eine Entität, die du schon hast
- **Temperaturen im Zeitplan:** Jeder Zeitplan hat seine eigene Zieltemperatur, Absenktemperatur und Temperatur bei offenem Fenster (leer = Gerät aus), das Gerät wählt nur seinen Plan. Bei mehreren Plänen bestimmt der erste aktive Plan das Ziel, der erste Plan die Absenkung und die Fenster-Temperatur
- **Fensterkontakte:** ein oder mehrere Kontakte je Thermostat; Fenster auf → Thermostat aus,
  Fenster zu → vorheriger Zustand (mit einstellbaren Verzögerungen)
- **Neustartfest:** Nach jedem Neustart von Home Assistant werden die Fensterkontakte geprüft
- **Externer Temperatursensor:** Regelung nach einem Raumsensor statt dem Thermometer des Thermostats
- **Etagen und Filter:** Geräte nach Etage gruppiert (aus den Etagen und Bereichen von Home Assistant); Filter nach
  Etage, Raum, Status oder Text, Sammelaktionen nur für die gefilterten Geräte
- **Gerätedaten:** alle Entitäten des Geräts eines Thermostats (Batterie, Ventilstellung, Signal, Kalibrierung, ...) als
  ausklappbare Liste auf der Karte; schwache Batterien werden hervorgehoben und protokolliert
- **Ventilposition:** je Gerät angezeigt (aus den Attributen des Thermostats, den Entitäten des Geräts oder einem optionalen Sensor)
- **Protokoll:** alles, was passiert, filterbar nach Gerät, Kategorie und Text
- Konfiguration direkt im Panel (Zahnrad, nur Administratoren)
- Dienste `climate_assistant.set_temperature`, `set_hvac_mode`, `apply_profile` für Automationen

## Temperaturverlauf
Die Übersicht zeigt die Durchschnittstemperatur aller Geräte mit einem Graphen der letzten 24 Stunden. Die Werte zeichnet
die Integration selbst alle 5 Minuten auf, die Recorder-Historie wird nicht benötigt.

## Zeitpläne
Die Seite „Zeitpläne“ (früher „Heizpläne“) kennt zwei Arten: **Heizungs-Zeitpläne** (Zeitfenster mit Ziel-, Absenk- und
Fenster-offen-Temperatur) und **Rollladen-Zeitpläne** (ein Rollladen ist zwischen „Öffnen“ und „Schließen“ offen, an
gewählten Wochentagen oder an Werktagen / freien Tagen, mit eigenen Positionen fürs Öffnen und Schließen). Ein Rollladen ohne Zeitplan fährt nicht nach der Uhr (Beschattung und Lüften bleiben); gib ihm einen Zeitplan.

## Rollläden
Die Rollläden wählst du in den Einstellungen (Reiter „Rollläden“). Pro Rollladen stellst du ein:
- **Beschattung:** Ausrichtung des Fensters (0 = Nord, 90 = Ost, 180 = Süd, 270 = West; trage ein, was dein
  Handy-Kompass anzeigt, z. B. „225° SW“ oder „Südwest“; eine Grafik erklärt die Winkel), wie weit die Sonne seitlich
  abweichen darf, die minimale Sonnenhöhe, die Position beim Beschatten. Ein
  Helligkeitssensor ist optional und gilt für alle Rollläden. Nach der Temperatur wird nur über die Außentemperatur (Sensor oder Wetter-Entität) geregelt: Solange es draußen kalt ist, wird nicht beschattet. Beschattet wird einmal pro Tag: Wolken öffnen den Rollladen nicht wieder, er öffnet erst, wenn die Sonne weitergezogen ist. Der Sonnenstand kommt von der Integration `sun`.
- **Lüften:** eine Position, auf die der Rollladen fährt, wenn sein Fenster geöffnet wird, während er tiefer steht. Danach
  fährt er zurück.

- **Sonnenuntergang:** Pro Rollladen stellst du den Haken „Bei Sonnenuntergang fahren“ und eine Position ein; dann fährt er zum Sonnenuntergang dorthin (nie weiter auf). Die
  Prozentangabe folgt Home Assistant (0 % = zu, 100 % = auf).
- **Tageszeiten:** kommen aus den Rollladen-Zeitplänen (Einstellungen › Zeitpläne). Den Werktags-Sensor wählst du in den allgemeinen Einstellungen (sonst gelten Montag bis Freitag).
  Ist zur Schließzeit ein Fenster offen (z. B. gekippt), schließt der Rollladen nur bis zur Lüftungsposition und danach
  ganz, sobald das Fenster zu ist.

Bei offenem Fenster oder offener Tür wird nichts bewegt, und eine Bedienung von Hand pausiert die Automatik.

## Fensterkontakte
Die Einstellungsseite „Fenster“ listet alle Kontakte mit ihrem Zustand und zeigt, welche Geräte und Rollläden darauf reagieren.
Automatisch gefundene Kontakte lassen sich dort abwählen (z. B. die Haustür).
Kontakte werden über die Geräteklasse gefunden (Binärsensoren der Klasse Fenster, Tür, Öffnung oder Garagentor) in den
Räumen deiner Geräte. Meldet das Gerät eines Kontakts auch einen Neigungswinkel (in Grad, 0 = zu, z. B. 10 = gekippt),
gehört er zu diesem Kontakt; ein Neigungssensor ohne ein solches Gerät ist kein Kontakt. Ein gekipptes Fenster pausiert die Heizung und schickt
Rollläden auf ihre Lüftungsposition.

## Sensoren
Die Integration legt einen Sensor **Haustemperatur** (Durchschnitt aller Geräte) und je einen Temperatursensor pro
Bereich mit verwalteten Geräten an (z. B. „Temperatur Wohnzimmer“) und je Etage (z. B. „Temperatur Erdgeschoss“). Nutze sie in Automationen, Dashboards und Statistiken.

Jeder Zeitplan hat einen **Binärsensor** (an, solange er in einem Zeitfenster liegt; Attribut `next_event` wie bei den
Schedule-Helfern).
Zwei Sensoren zählen die **geöffneten** und **geschlossenen Rollläden** (die in den Rollladen-Einstellungen gewählten;
teilweise offen zählt als geöffnet).
Zwei weitere Sensoren zählen die **geöffneten** und die **gekippten Fenster** (jedes Fenstergerät einmal; die Attribute
listen die Geräte auf). Türen werden nicht gezählt.

## Modi
Die Kopfleiste zeigt immer den aktuellen Modus: Der **Wintermodus** ist der normale Betrieb (Zeitpläne, Fensterlogik und
Temperaturen arbeiten wie eingestellt), der **Urlaubsmodus** (kombinierbar mit Winter- oder Sommermodus) hält alle Geräte auf der Absenktemperatur, optional über eine vorhandene Entität gesteuert (Einstellungen), und der
**Sommermodus** (siehe unten) pausiert alles und hält die Thermostate aus.

## Braucht Aufmerksamkeit
Das Panel zeigt über den Geräten einen Kasten **„Das braucht Aufmerksamkeit“**, und der Binärsensor **Braucht
Aufmerksamkeit** (mit der Liste in den Attributen) ist an, solange es ein Problem gibt. Ein Problem gilt, wenn
- ein Thermostat 10 Minuten **nicht erreichbar** ist,
- ein Thermostat 10 Minuten lang **keine Befehle annimmt** (die Wiederholungen schlagen fehl),
- seine **Batterie schwach** ist, oder
- sein **Ventil 45 Minuten voll offen** ist, der Raum aber nicht wärmer wird, obwohl er mindestens 1 Grad unter dem Soll
  liegt (Heizkörper kalt: Kessel, Pumpe, Ventil?).

Jedes Problem steht auch im Protokoll und wird als Ereignis gesendet (`climate_assistant_event`, Art `problem`). Unter
Einstellungen → Allgemein → *Benachrichtigung bei Problemen* wählst du eine Home-Assistant-Benachrichtigung oder einen
`notify`-Dienst (zum Beispiel dein Handy); gesendet wird einmal beim Auftreten (eine Home-Assistant-Benachrichtigung
verschwindet, wenn das Problem behoben ist).

## Anwesenheit (Abwesend-Modus)
Einstellungen → Allgemein → *Anwesenheit*: Personen oder Geräte-Tracker hinzufügen. Ist keine davon für die eingestellte
Zeit (Standard 10 Minuten) zu Hause, halten alle Thermostate die Temperatur des Profils **Abwesend** (nie höher als ihr
eigenes Soll), und die Heizungs-Zeitpläne pausieren; die Kopfzeile zeigt „Abwesend“. Kommt jemand heim, gilt sofort wieder
der Plan. Urlaubs- und Sommermodus haben Vorrang. Bleibt die Liste leer, ist die Funktion aus.

## Verlauf, Lernen und Sicherung
- **Verlauf pro Thermostat:** Karte aufklappen (▾): Raumtemperatur, Soll und Ventilöffnung der letzten 24 Stunden.
- **Fenster-Warnung:** Einstellungen → Allgemein → *Komfort & Fenster* → *Fenster-Warnung nach (min)* meldet ein Fenster, das die Heizung so lange
  pausiert (ein Problem wie unter *Braucht Aufmerksamkeit*; bei gewählter Benachrichtigung auch als Meldung).
- **Aufheizzeiten lernen (passiv):** Startet ein Heizplan und liegt der Raum mindestens 1 Grad unter dem Soll, wird die
  Zeit bis auf 0,3 Grad an das Soll gemessen (gestörte Läufe - offenes Fenster, Handänderung, Moduswechsel - zählen nicht).
  Unter *Einstellungen → Räume → (Raum) → TRVs → Vorheizen* steht der Vorschlag (Median der letzten Beobachtungen, ab drei) mit einem
  Knopf *Übernehmen*. **Es wird nichts automatisch geändert.**
- **Einstellungen kopieren:** Ein Thermostat oder Rollladen kann die Einstellungen eines anderen übernehmen (Fenster- und
  Türzeiten, Vorheizen; Winkel, Positionen, Lüften, Sonnenuntergang); gespeichert wird erst mit „Speichern“.
- **Sicherung:** *Einstellungen → Allgemein → Sicherung* exportiert alle Einstellungen als JSON-Datei; beim Importieren
  landen sie ungespeichert in den Einstellungen und werden mit „Speichern“ übernommen.

## Zentralheizung (Brennwerttherme, nur lesen)
Einstellungen → Wärmeerzeuger: Wähle die **Integration deiner Therme** (zum Beispiel myVAILLANT), dann werden die passenden Entitäten
automatisch eingetragen (jede lässt sich ändern; den Gaszähler wählst du selbst), oder wähle die Sensoren deiner Therme (Außentemperatur, Vorlauftemperatur, Zustand der Therme, den
Gaszähler in kWh und optional Heizkurve, Außentemperatur-Abschaltgrenze und Min. Vorlauftemperatur als reine Anzeige). Ist
etwas gesetzt, erscheint neben den Modus-Knöpfen ein Knopf **Heizung**. Die Seite zeigt über 7, 28 oder 90 Tage:
- Gas pro Tag (Heizen und Warmwasser) und **Gas je Gradtag**,
- den Warmwasser-Anteil, **Brennerläufe** pro Tag mit Länge (aus den Impulsen des Gaszählers) und den Anteil der Heizzeit,
  in dem der Kessel **brennt, obwohl alle Ventile zu sind**,
- das **offenste Ventil über der Außentemperatur** und den **Vorlauf über der Außentemperatur**: Liegt das offenste Ventil
  bei milder Witterung weit unter 50 %, braucht kein Raum die hohe Vorlauftemperatur,
- Beobachtungen in einfachen Worten (zum Beispiel „Heizen bei warmem Wetter“). Das sind Beobachtungen, keine Anweisungen.

Es wird nichts gesteuert: Climate Assistant liest nur. Die Daten liegen 400 Tage in einer eigenen Datei
(`.storage/climate_assistant_heating`). Hinweise: Der Gaszähler kann die Gasquelle des **Energie-Dashboards** sein (Einstellungen → Wärmeerzeuger → Gaszähler) oder ein eigener Sensor;
erzählt in kWh (Kubikmeter werden mit einem üblichen Faktor umgerechnet und sind nur eine Schätzung) und **darf auf null zurückfallen**
(zum Beispiel ein ESPHome-Zähler nach einem Update): Was er nach dem Reset anzeigt, zählt als Verbrauch seit dem Reset; sehr kurze Brennerläufe unter etwa zwei Minuten gehen verloren, weil
der Zähler nur bei jedem Impuls meldet; Heizen und Warmwasser werden an den Wörtern im Zustand der Therme erkannt
(„heat…“ / „dhw“, „water“).

### Empfehlungen und Warmwasser (weiter nur lesend)
Die Seite zeigt außerdem **Empfehlungen zum Ausprobieren**: einen konkreten Wert mit Begründung und der Datenlage, zum
Beispiel „Heizkurve von 1,35 auf 1,30 senken“ (das offenste Ventil bleibt bei Heizwetter weit unter 60 % und kein Raum war
zu kalt), „erhöhen“ (ein Raum lag eine Weile mehr als 1 Grad unter Soll, obwohl sein Ventil fast ganz offen war - Komfort geht
vor), „Abschaltgrenze von 19 auf 16 °C senken“ (Heizen an milden Tagen), dazu Hinweise zum Takten und zur Zirkulationspumpe.
Mit weniger als 7 Heiztagen wird nichts vorgeschlagen. Climate Assistant ändert **nichts** an der Therme: Du stellst einen Wert
selbst, wartest 7 bis 14 Tage und liest das Ergebnis unter **Änderungen und Wirkung** (Gas je Gradtag vorher und nachher, mit
Warnung bei stark unterschiedlichem Wetter).

Optional (Einstellungen → Wärmeerzeuger) trägst du die Warmwasser-Entitäten ein (Speichertemperatur, Zieltemperatur,
Zirkulationspumpe, Sonderfunktion wie Boost oder Legionellenschutz): Die Seite zeigt dann die Speichertemperatur, die
Laufzeit der Zirkulationspumpe pro Tag, wie oft der Speicher nachgeladen wird und die Sonderfunktionen.

### Gas-Impulssensor, Warmwasser aktiv und Diagnose
- **Impulssensor:** Hat dein Gaszähler einen Impulssensor (ein Binärsensor, der bei jedem Impuls ein- und ausschaltet, zum
  Beispiel „Live-Impuls“ eines ESPHome-Gaszählers), wähle ihn unter *Gas-Impulssensor* und gib das Gas je Impuls an (meist 0,01 m³) und
  die Energie je m³ (Brennwert x Zustandszahl, steht auf deiner Gasrechnung, etwa 10,3 kWh/m³: 0,103 kWh je Impuls). Climate Assistant
  zählt die Impulse selbst und führt einen eigenen kWh-Zähler, der **nie auf null zurückfällt** (ein ESPHome-Summenwert tut
  das nach einem Update) und Brennerläufe genau erkennt; er hat Vorrang vor einem kWh-Zähler. Jeder Impuls wird dem zugeordnet, was die Therme in dem Moment tut (Heizen oder
  Warmwasser, aus dem Zustand der Therme), sodass auch kurze Warmwasser-Läufe richtig zählen. Impulse, während Home Assistant
  aus ist, gehen verloren.
- **Warmwasser aktiv:** eine optionale Entität, die an ist, solange Warmwasser geladen wird (zum Beispiel „Domestic Hot
  Water 0“). Sie hat Vorrang vor den Wörtern im Zustand der Therme, damit Warmwasser-Gas nicht als Heizen gezählt wird, wenn
  der gewählte Zustand nur der des Heizkreises ist.
- **Diagnose:** Eine Karte auf der Heizungsseite zeigt, was die Auswertung sieht: was die Therme gerade tut (Heizen /
  Warmwasser), den Gaszähler (Impulse heute, Abstand der Impulse und die daraus abgeleitete Leistung, letzte Änderung), das
  Gas von heute nach Art und jeden gewählten Sensor mit Wert und Alter der letzten Änderung.

**Sensoren.** Sobald eine Heizung eingerichtet ist, legt Climate Assistant Sensoren an seinem Gerät an: *Gasverbrauch*, *Gasverbrauch Heizen* und *Gasverbrauch Warmwasser* (kWh, `total_increasing`, fallen nie auf null zurück und können deshalb im Energie-Dashboard verwendet werden), *Gasleistung*, *Gas heute*, *Gas je Gradtag*, *Warmwasser-Anteil*, *Brennerläufe heute* sowie die Binärsensoren *Brenner läuft* und *Warmwasser wird geladen*. Die Summen zählen ab dem Update auf diese Version.

### Räume: kommt die Wärme an?
Ein Abschnitt auf der Heizungsseite listet jeden Raum: wie lange sein Ventil voll offen war und davon, wie lange der Raum
mehr als 1 Grad unter Soll lag („zu kalt bei vollem Ventil“), mit durchschnittlichem Fehlbetrag sowie Außen- und
Vorlauftemperatur in dieser Zeit. Aus den letzten 7 Tagen folgt, ob der Wärmemangel ein Problem **des ganzen Hauses** ist
(fast alle Räume; die Heizkurve könnte zu niedrig sein, dann wird „Heizkurve erhöhen“ empfohlen) oder **einzelner Räume**
(ein örtlicher Grund: Luft im Heizkörper, klemmendes Ventil, fehlender hydraulischer Abgleich, zu kleiner Heizkörper; dann
wird empfohlen, diese Heizkörper zu prüfen, und die Kurve des ganzen Hauses wird *nicht* erhöht).

### Empfehlung übernehmen (nur auf Knopfdruck)
Einstellungen → Wärmeerzeuger → *Empfehlungen übernehmen* (standardmäßig aus) erlaubt bei einer Empfehlung den Knopf
**Übernehmen**. Er schreibt genau den vorgeschlagenen Wert in die **Zahlen-Entität** deiner Therme (Heizkurve oder
Abschaltgrenze; ein Sensor lässt sich nicht beschreiben), nach einer Bestätigung und nur wenn
- die Empfehlung aktuell ist (das Backend prüft es noch einmal),
- der Wert in deinen Grenzen liegt (leer = Standard: Kurve 0,8-1,6, Abschaltgrenze 14-19 °C, Min. Vorlauf 25-40 °C) und in
  dem, was die Entität selbst erlaubt, und der Schritt klein ist (Kurve höchstens 0,15, Abschaltgrenze 4 °C),
- der Wert nicht schon in den letzten 24 Stunden geändert wurde.

Deine eigenen Werte von vor der ersten Änderung werden gemerkt; **Zurück auf meine Werte** stellt sie wieder her. Jede
Änderung steht im Protokoll, die Wirkung unter *Änderungen und Wirkung*. Für die Min. Vorlauftemperatur gibt es noch keine
Empfehlung, dafür lässt sich also nichts übernehmen. Ohne deinen Klick wird nie etwas geschrieben.

## Sommermodus
Der Sommermodus pausiert die gesamte Steuerung und hält alle Thermostate ausgeschaltet: Zeitpläne, Fensterlogik und Urlaubsmodus
tun nichts, und ein Thermostat, das nach einem Neustart wieder heizt, wird erneut ausgeschaltet. Am Ende bekommt jedes Gerät
seine vorherige Solltemperatur und Betriebsart zurück, und die Zeitpläne gelten wieder.

- **Mit einer vorhandenen Entität:** Einstellungen → Allgemein → *Sommermodus* → eine `input_boolean`, `switch`, `binary_sensor`
  oder `schedule` wählen. „an“ = Sommermodus, „aus“ = die Steuerung läuft wieder (bei „nicht verfügbar“ bleibt der letzte Zustand).
  Bei `input_boolean` und `switch` schaltet der Knopf im Panel diese Entität, schreibgeschützte Entitäten werden nur verfolgt.
- **Ohne:** den Knopf **Sommer** im Panel oder den Dienst `climate_assistant.set_summer_mode` benutzen.

**Außerhalb des Sommermodus bleibt ein Heizkörper-Thermostat nicht ausgeschaltet.** Wird es ausgeschaltet (Dienst
`climate_assistant.set_hvac_mode`, Panel oder am Gerät) oder steht „aus“ noch als gespeicherter Wunsch da, stellt Climate Assistant es
wieder auf Heizen und schreibt „Aus ignoriert außerhalb des Sommermodus“ ins Protokoll. Klimaanlagen (Geräte, die kühlen können) sind
ausgenommen. Abschaltbar unter Einstellungen → Allgemein → *Heizkörper-Thermostate nie ausgeschaltet lassen*.

## Bereiche und Fensterkontakte
Lege Thermostate und Fenster-/Türsensoren in denselben Bereich von Home Assistant. Climate Assistant nutzt dann alle
Binärsensoren der Klassen `window`, `door`, `opening` und `garage_door` dieses Bereichs für jedes Thermostat darin:
Öffnet eines von drei Fenstern im Wohnzimmer, gehen beide Heizkörperthermostate im Wohnzimmer aus, und sie gehen erst wieder
an, wenn alle drei geschlossen sind. Unter Einstellungen → Allgemein (alle Geräte) oder Einstellungen → Räume (ein Thermostat) lässt sich das abschalten, und
einzelne Kontakte können weiterhin je Gerät ergänzt werden. Das Panel gruppiert nach Etage und Bereich und zeigt die
Kontakte jedes Raums mit ihrem Zustand.

## Etagen
Die Zuordnung kommt aus Home Assistant: Einstellungen → Bereiche, Zonen & Beschriftungen. Lege dort Etagen an und
ordne die Bereiche (Räume) zu; Geräte nehmen den Bereich der Entität oder ihres Geräts. Geräte ohne Etage erscheinen
unter „Ohne Etage“.

## Einstellungsübersicht

Was allgemein und was pro Gerät eingestellt wird (Einstellungen → Übersicht zeigt dieselbe Liste im Panel). Bleibt ein
Wert am Gerät leer, gilt der allgemeine.

| Einstellung | Allgemein | Pro Thermostat | Pro Rollladen |
|---|---|---|---|
| Profile (Komfort 21, Eco 18, Abwesend 16 °C) | ✔ | | |
| Plan-Temperaturen: Soll 21, Absenkung 17, Fenster offen (leer = aus) | ✔ | ✔ (eigene Werte) | |
| Heizkörper nie ausgeschaltet lassen | ✔ | | |
| Sommer-/Urlaubsmodus-Entität, Workday-Sensor | ✔ | | |
| Fensterkontakte der Räume automatisch, ignorierte Kontakte, Neigungsschwelle | ✔ | | |
| Fensterkontakte des Geräts, Raumkontakte an/aus | | ✔ | ✔ (Kontakte des Fensters) |
| Fenster-Verzögerung Pausieren 30 s / Fortsetzen 60 s | | ✔ | |
| Externer Temperatursensor, Ventil-Sensor, Vorheizen | | ✔ | |
| Helligkeitssensor und Schwelle (20000 lx) | ✔ | | |
| Außentemperatur-Sensor und Minimum (18 °C) | ✔ | | |
| Beschattung nach 5 Min, Öffnen nach 15 Min, Pause nach Handbewegung 60 Min | ✔ | | |
| Tageszeiten Öffnen / Schließen (Werktag, freier Tag) und Positionen | ✔ | | ✔ (eigene Zeiten, Folgen an/aus) |
| Sonnenuntergang: Haken „Bei Sonnenuntergang fahren“ und Position | | | ✔ (nur hier) |
| Ausrichtung, Sonnenwinkel links / rechts (80°), Mindest-Elevation (10°), Beschattungs-Position (30 %) | | | ✔ |
| Lüftungs-Position bei offenem Fenster | | | ✔ |
| Zeitpläne (Heizung oder Rollladen, Zeitfenster mit Wochentagen oder Werktag / freier Tag) | ✔ | pro Gerät zugeordnet | pro Gerät zugeordnet |

Fenster haben keine eigenen Einstellungen, sie wirken über ihre Kontakte.

## Protokoll
- **Panel → Listen-Symbol (oben rechts):** jede Entscheidung mit Zeit, Gerät, Kategorie und Klartext, filterbar nach
  Gerät, Kategorie (Fenster, Ventil, Zeitplan, Änderungen, Befehle, System, Fehler) und Freitext.
  Die letzten 300 Einträge bleiben nach einem Neustart erhalten.
- **Home-Assistant-Log:** alle Einträge auf `info`-Ebene; mehr Details mit `logger:` →
  `custom_components.climate_assistant: debug`.
- **Ereignis `climate_assistant_event`** für Automationen und das Logbuch.

## Installation (HACS)
1. HACS → Benutzerdefinierte Repositories → Repository als *Integration* hinzufügen
2. „Climate Assistant“ installieren, Home Assistant neu starten
3. Einstellungen → Geräte & Dienste → Integration hinzufügen → **Climate Assistant**
4. **Ein Thermostat** auswählen – mehr fragt die Einrichtung nicht. Dann in der Seitenleiste **Climate Assistant** öffnen und dort alles Weitere einstellen: weitere Geräte, Profil-Temperaturen, Heizpläne, Fenster und Türen, Rollläden, Heizungsanalyse.

### Beta-Version testen
Neue Funktionen erscheinen zuerst als **Beta-Versionen** (Pre-Releases wie `0.58.0-beta.12`, siehe [Releases](../../releases)). Die stabile Version ändert sich erst, wenn sich eine Beta bewährt hat.
1. HACS → **Climate Assistant** → ⋮ (oben rechts) → **Erneut herunterladen**
2. **Beta-Versionen anzeigen** einschalten, die neueste `…-beta.N`-Version wählen, dann Home Assistant neu starten.
3. Zurück zur stabilen Version: genauso vorgehen und die neueste Version ohne `beta` im Namen wählen.

Betas sind vor dem Release nur mit simulierten Geräten getestet: Bitte melde, was du siehst, in den [Issues](../../issues) (was du getan hast, was passiert ist, das Protokoll des Panels hilft). Sichere vorher deine Einstellungen (Einstellungen → Sicherung). Betas entstehen auf dem Branch `beta`, `main` enthält immer die stabile Version.

Siehe auch [README.md](README.md), [CHANGELOG.md](CHANGELOG.md) und das [Wiki](https://github.com/weskona/climate-assistant/wiki).

## Umstieg von „Heat Assistant“
Das Projekt wurde umbenannt, der interne Name der Integration ist jetzt `climate_assistant` statt `heat_assistant`.
Einstellungen, Geräte, Zeitpläne und der gespeicherte Zustand werden übernommen, die Integration muss aber neu
hinzugefügt werden:

1. Neue Version installieren, den alten Ordner `custom_components/heat_assistant` löschen, neu starten.
2. Einstellungen → Geräte & Dienste → Integration hinzufügen → **Climate Assistant**, das vorausgefüllte Formular bestätigen.
3. Den alten Eintrag „Heat Assistant“ löschen und `heat_assistant.*`-Dienste sowie das Ereignis `heat_assistant_event`
   in Automationen umbenennen.
