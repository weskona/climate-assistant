# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.58.0] - 2026-12-18

### Added
- Comfort settings: the humidity limits can be set, general and per room (Settings › Comfort): "Too humid from" (default 70 %; mould risk in the room evaluation and the air page, the mould problem, the raise at high humidity, the colour on the card) and "Advise airing from" (default 60 %; the sensor "airing advised"). Without a change nothing differs. (Feuchte-Grenzen einstellbar.)
- Room evaluation: setting "Long open windows are normal" (general and per room, default off; Settings › Comfort), for example for bedrooms. Openings over 2 hours and long openings in the cold are then shown in the statistics, but give no note and no points off. (Lange offene Fenster sind normal, z. B. im Schlafzimmer.)
- Own weather station (Settings › General › Weather): choose the device of a weather station; its temperature and humidity are the local outdoor values (the airing advice uses them, the outdoor sensor of the heating still takes precedence for the temperature), and all its readings are listed under the choice. The weather entity stays the source of the forecast and the fallback. (Eigene Wetterstation für die Werte vor Ort.)
- Airing: the device card shows the numbers behind the airing advice: water in the air inside and outside in g/m³ and the verdict (airing dries / room not humid / outside not drier / window open / no outdoor humidity). Needs the weather entity for the outdoor humidity. (Lüften: Anzeige der Werte dahinter.)
- Shutters, early shading: its own weather entity for the forecast high of the day (Settings › General › Weather); the current temperature still comes from the outdoor sensor. Without a choice the general weather entity is used as before. (Eigene Wetter-Entität für den Tageshöchstwert.)
- Heat load: rooms under the roof. A tick "Room under the roof / with dormers" shows two fields: the sloping roof area above the room (replaces the room size as the ceiling area) and the dormer walls (added to the outside wall). Without the tick the calculation is unchanged. (Heizlast mit Dachschräge und Gauben.)
- Shutters: TV shading per shutter (Settings › Rooms › shutter › TV shading): when the sun is in its own azimuth range (independent of the window direction), above the minimum elevation, and the TV is on (a media player, a switch or a power sensor from a set wattage), the shutter moves to the chosen position and back afterwards. Off without a TV entity; it can start several times a day. (TV-Beschattung.)
- Shutters: early shading on hot days (Settings › General › Shutters): from a time of day (default 10:00), with an outdoor temperature of at least a set value, a shutter already shades when today's forecast high of the weather entity is above a limit, even if the normal minimum outdoor temperature is not reached yet. Off while the limit is empty, so existing settings behave as before. Shutters only (not awnings). (Früh beschatten bei Hitzevorhersage.)
- Shutters: per shutter "Only open by itself in vacation mode" (off by default; the daily opening or sunrise opening only happens while vacation mode is on, a presence simulation; closing still follows the schedule) and an optional "Random shift in vacation (± min)" that moves opening and closing by a random time each day while vacation mode is on. Existing shutters behave as before. (Rollladen: Urlaubsmodus als Anwesenheitssimulation.)
- Heating history from the recorder (Settings › Heat generator › Gas meter › "Rebuild the history from the recorder"): on request, once, the daily figures (gas for heating and hot water, hot water charges, outdoor, flow and tank temperature) are recalculated for the past: the last days exactly from the state history in steps of five minutes with the same rules as live, older days as an approximation from the hourly long-term statistics (not with a boiler state entity, whose text cannot be averaged). Days measured live are never overwritten; calculated days are marked. Needs the gas meter (not a pulse sensor) and a power or state sensor. Nothing happens without the click. (Heizungsverlauf aus dem Recorder nachrechnen.)
- Wiki pages in English and German (`docs/wiki`: installation, beta versions, shutters, awnings, windows and doors, heating and boiler, appearance, troubleshooting). A new workflow copies them to the GitHub wiki when `main` changes them (or on request). (Wiki-Seiten auf Deutsch und Englisch, per Workflow ins GitHub-Wiki veröffentlicht.)
- Awning control (covers of the device class "awning" are found in their room under Settings › Rooms › Awnings, where each is switched on; optional, nothing changes without one): per awning a wind sensor (limit in km/h, for how long, how long to stay in) and a rain sensor (binary or numeric) retract it at once and before anything else, also after a manual move; in the sun (own azimuth range, minimum sun elevation, minimum outdoor temperature, optional brightness and indoor temperature) it extends after a delay and retracts again when the conditions are gone. A manual move pauses only the sun automation. Awnings are not offered as shutters (unless already set up as one). (Markisensteuerung mit Wind-, Regen- und Sonnenautomatik.)
- Heating mode without a boiler state entity: with the power consumption of the boiler (W) and the return (and, if set, the hot water temperature) Climate Assistant tells standby, heating and hot water itself. The boiler works above a power limit (30 W); the return clearly above the flow (+3 K) or a rising tank (1.5 K per 10 minutes) means hot water, otherwise heating. All three limits are adjustable; a chosen boiler state entity still wins and nothing changes without the power sensor. (Betriebsart der Therme ohne Zustandssensor aus Leistung, Rücklauf und Speichertemperatur.)
- Appearance (Settings › General › Appearance): design automatic (follows the Home Assistant theme, light or dark) / light / dark, stored per user account; a name of your own for the sidebar entry (changes at once); and the panel as a dashboard card (`type: custom:climate-assistant-card`, optional `height`), switched on in the same card. Defaults: automatic design, the name "Climate Assistant", no card. The panel has a light colour scheme now. (Darstellung: automatisch hell/dunkel, eigener Name in der Seitenleiste, Panel als Dashboard-Karte.)
- Shutters, two options per shutter (both off by default, so nothing changes for existing setups): "Lock-out protection" drives a shutter back to where it stood when it is driven down (by hand, a switch, another automation) while its door or window contact is open; "Lift fully when the door is opened" moves a lower shutter fully up when its contact (e.g. a terrace door) opens and back after closing. (Aussperrschutz und Auffahren bei geöffneter Tür, je Rollladen, standardmäßig aus.)
- Shutters can follow the sun (per shutter, Settings › Rooms › shutter › Daily): "open at sunrise, but not before the set time" (workday and free day as set), "open at the set time, only on days it is before sunrise", "close exactly at sunset" or "close at sunset, but not before the set time" (without a closing time the sun alone closes), a "position while dark" (at the opening time before sunrise only to that position, sunrise then opens fully), or "never open by itself" (sunset position and closing still work). Sunrise and sunset can be shifted by minutes (generally and per shutter); the offset also applies to the position at sunset. (Rollläden folgen Sonnenaufgang/-untergang mit Zeitversatz; nie von selbst öffnen.)
- Comfort rating adjustable (Settings › General › Comfort rating, generally and per room): allowed deviation, heat-up time after a rise of the wish, night rated or left out, start and end of the night, and the limits for the yellow and red hint. A room's own values override the general ones. The room card explains how the value is calculated (ⓘ). (Komfortbewertung einstellbar, allgemein und je Raum, mit Erklärung in der Raumkarte.)
- Air conditioner option "Hide in winter mode": its card disappears from the overview in winter mode and returns in summer mode (display only). (Klimaanlage im Wintermodus ausblenden.)
- Return temperature of the heating (optional, in the heating settings next to the flow temperature; found automatically in boiler integrations such as myVAILLANT): shown as a tile "Return temperature" and a chip "Spread" (flow minus return); with a gas boiler a return above 55 °C while heating gets the hint that it hardly condenses. (Rücklauftemperatur als optionales Feld, Anzeige mit Spreizung und Hinweis ab 55 °C bei Gas.)
- Heat load: two new wall types for basement rooms, "basement wall against the ground, insulated outside" (U 0.3) and "not insulated" (U 1.2). The ground stays around 5 °C, so such a wall counts at 45 % of the temperature difference. (Heizlast: Kellerwand gegen Erdreich, gedämmt oder ungedämmt.)
- Heat distribution on the room evaluation page: a card says which rooms get rather too much or too little heat (valve share against the share by room size, time too warm, target not reached with an open valve) and what helps (lower target or earlier setback for oversupplied rooms, flow temperature and heating curve only when no room is undersupplied). A guide from the valve times, not a hydraulic balancing: it needs no adjustable valves and does not change anything itself. (Wärmeverteilung auf der Raumauswertung: Räume mit zu viel oder zu wenig Wärme samt Hinweis, als Richtwert, kein hydraulischer Abgleich.)
- "Export log" button on the backup page: downloads the activity log together with the state of the shutters (queued moves, day markers) as a file, to find out why something did not happen. (Knopf „Protokoll exportieren“ im Backup-Tab: Aktivitätsprotokoll samt Rollladen-Zustand als Datei.)
- The log now says why a shutter did not move at sunset: "Sunset: no move, the closing time 17:00 has already passed" or "…the shutter is closing at its closing time". (Das Log nennt jetzt den Grund, warum der Rollladen bei Sonnenuntergang nicht gefahren ist.)
- Shutter effect in the room evaluation: the position of every shutter (and whether the sun shines on it) is recorded every 5 minutes for a week and included in the room data export. The room evaluation compares hour-long stretches without heating and without an open window: at night how much less heat the room loses with the shutter closed, and in the sun how much faster it warms with the shutter open (the heat lost to the cold outdoor air is added back, using the loss rate the room showed at night). Hours with a cloud cover of 50 % or more (from the chosen weather entity) do not count as sun, the first hour after the heating went idle is skipped, the night is compared within the night hours, and a comparison is only shown with at least 8 hours per state and marked as a guide; it does not change the score. Only tested with simulated data. (Rollladen-Wirkung in der Raumauswertung: Stellung wird aufgezeichnet und im Export enthalten; Vergleich geschlossen/offen für Wärmeverlust nachts und Aufheizung bei Sonne, ab 4 Vergleichen je Zustand, ohne Einfluss auf den Score.)
- Humidity sensor per room: each thermostat can have a humidity sensor (in the device settings under "Sensors"; without a choice the sensor with the device class humidity in the same area is used). The card shows the humidity (red from 70 %, with the dew point in the tooltip). (Feuchtesensor je Raum: Auswahl in den Geräte-Einstellungen, sonst automatisch der Sensor im selben Bereich; die Karte zeigt die Luftfeuchte, ab 70 % rot.)
- Mould warning: if the humidity of a room stays at 70 % or more for 4 hours, a problem "mould risk" is reported (panel, log and the chosen notification); it ends below 65 %. One warning per room. (Schimmel-Warnung bei 70 % und mehr über 4 Stunden, endet unter 65 %.)
- Air quality: a CO2 sensor (device class carbon_dioxide, chosen in the device settings or found in the same area) and a VOC sensor are shown on the card ("CO₂ 820": green below 1000 ppm, amber up to 1400, red above; VOC as a plain value). From 1400 ppm the "Air out" badge appears (window closed), and CO2 above 1400 ppm for 20 minutes is reported as a problem "stale air" (ends below 1200 ppm). (Luftgüte: CO₂- und VOC-Sensor je Raum auf der Karte, Hinweis „Lüften“ ab 1400 ppm, Meldung nach 20 Minuten.)
- New page "Room air" (button 💧 next to "Heating" as soon as a room has a humidity, CO2 or VOC sensor): every room is rated good / attention / critical from the last 24 hours, 3 or 7 days: current values with dew point, charts of the last 24 hours with the limits, the share of time above 70 % humidity or above 1000 / 1400 ppm CO2, and a plain recommendation (mould risk, too humid, too dry, stale air). A room needs at least an hour of readings before it is rated. The readings are recorded every 5 minutes for a week. (Neue Seite „Raumluft“ mit Bewertung je Raum, Verlauf, Zeitanteilen und Empfehlungen.)
- Airing hint: a small "Air out" badge appears on the card when the room is humid (60 % or more) and the air outside holds at least 2 g/m³ less water (outdoor temperature and the humidity of the weather entity are needed; not while a window is open). (Hinweis „Lüften“, wenn die Außenluft deutlich weniger Wasser enthält.)
- Sensors of the room air for dashboards and automations: per room (area) with a humidity sensor `{room} humidity` (with the dew point and the state of the humidity boost as attributes), per room with a CO2 sensor `{room} CO2`, and two yes/no sensors `{room} mould risk` (on while the mould problem is declared) and `{room} airing advised` (humid inside and drier outside, or CO2 above 1400 ppm with the window closed). (Sensoren je Raum: Luftfeuchte, CO₂, Schimmelgefahr und „Lüften empfohlen“ für Dashboards und Automationen.)
- Airing evaluation: the "Room air" card shows what airing achieved (number of window openings of 3 to 60 minutes, average duration and how many humidity points lower the room was 5 minutes after closing). (Auswertung „Lüften“: Wirkung des Lüftens je Raum.)
- The humidity boost survives a restart and keeps its state for up to 30 minutes when the humidity sensor is silent. (Der Boost bleibt nach einem Neustart und bei kurzem Sensor-Ausfall erhalten.)
- Humidity boost (opt-in, off by default; setting "Raise the setpoint by 1 °C at high humidity" under general settings): at 70 % humidity or more a radiator is set 1 °C higher, and back to the plan below 65 %. It needs a humidity sensor and does not apply with an open window, away, vacation or summer mode, nor to air conditioners; the card shows "+1" next to the humidity and the log records start and end. (Schalter „Bei hoher Feuchte Soll um 1 °C anheben“, standardmäßig aus: ab 70 % Feuchte Heizkörper-Soll +1 °C, unter 65 % zurück; nicht bei Fenster offen, Abwesenheit, Urlaub, Sommer.)
- New page "Room evaluation" (button 📊 on the overview, range 1/3/7 days): every room gets a score from 0 to 100 and a ranking. It shows the comfort share (day/night) and the deviation from the target, how often the target was not reached despite an open valve, heat-up time per degree, cooling-down rate (rating good/medium/poor), airing behaviour (openings per day, longest opening, airing in the cold, windows left open), the valve open share as a guide to the energy share, humidity peaks with drying time (e.g. bathroom) and the night (temperature, CO2). Plain recommendations are derived from it. Only evaluated from recorded data, not tested with a real system yet. (Neue Seite "Raumauswertung" mit Score 0–100 pro Raum, Komfort, Aufheizzeit, Auskühlrate, Lüftverhalten, Ventilanteil, Feuchtespitzen, Nacht und Empfehlungen.)
- Window openings are recorded per thermostat (start, end, temperature) and the room history of thermostats now covers a week. (Fensteröffnungen werden pro Thermostat aufgezeichnet, der Raumverlauf umfasst eine Woche.)
- Sensors of the room evaluation per room (area with a heating thermostat): `{room} score`, `comfort` (%), `heat-up time` (min/K), `cooling time constant` (h) and `airings per day`, for dashboards and automations; they stay empty until enough history is collected and are refreshed every ten minutes. (Sensoren der Raumauswertung pro Raum: Score, Komfort, Aufheizzeit, Auskühlzeitkonstante, Lüftungen pro Tag.)
- Websocket command `climate_assistant/get_rooms` for the room evaluation.

### Changed
- Settings › General has a new section "Weather": the weather entity, the own weather station and everything the shutters take from the weather (outdoor temperature, early shading on a hot day, brightness sensor) moved there from the sections "Energy" and "Shutters". Nothing changes in the behaviour or the stored settings. (Alles zum Wetter in einem Abschnitt.)
- Settings › General redesigned like the schedules page: a list of five sections on the left (Operation, Comfort & windows, Shutters, Energy & analysis, System) with the cards of the chosen section below each other on the right, instead of one long page with uneven gaps. Nothing was removed or renamed. (Einstellungen › Allgemein neu gegliedert.)
- Room settings: the contacts tab and the room summary say "Doors" for rooms with only door contacts and "Windows & doors" for a mix, instead of always "Windows". (Räume mit nur Türkontakten zeigen „Türen“ statt „Fenster“.)
- The activity log keeps 2000 entries instead of 300 (several days; the page shows the newest 500, the filters and the search reach back further, and "Export log" holds everything). (Das Protokoll hält 2000 statt 300 Einträge.)
- The heated floor area of the building key figure (kWh per m² and year) is now the sum of all rooms of the heat load calculation, including rooms without a thermostat such as living rooms in the cellar; an unheated room is left out by unticking it there. Before only the rooms with a thermostat counted, which made the figure too high. (Beheizte Fläche der Gebäude-Kennzahl: Summe aller Räume der Heizlast-Berechnung, auch ohne Thermostat.)
- Settings by room: the navigation is a tab bar at the top (Overview · General · Schedules · Rooms · Heat generator · Backup). The former tabs for thermostats, air conditioners, shutters, windows and heat load are now tabs of a room: under "Rooms" the list of the rooms by floor stands on the left (floors can be folded in, all are folded in at first) and the chosen room is on the right, and the room has one tab per kind of device it contains. The house-wide window settings (tilt angle, door delay, open-window alert) moved to "General". Devices without a room are listed as "No area", and rooms without thermostat, shutter or window contact form their own group "Without sensors" at the end of the list. (Einstellungen nach Räumen: Tableiste oben, ein Raum mit Tabs für Thermostate, Klimaanlage, Rollläden, Fenster und Heizlast; die Fenster-Einstellungen für das ganze Haus stehen unter „Allgemein“.)
- Room card: the thermostats and the shutters of a room are shown together in one framed block. The first line is the room name (with the window state on the right), the next lines list the problems of the room in red (a thermostat that does not answer, a weak battery, a shutter without a position). Shutters without a room stay in the "Shutters" section. (Raumkarte: Thermostate und Rollläden eines Raums in einem Rahmen, darunter die Fehlermeldungen des Raums.)
- The panel's source (one file of 4500 lines) is split into parts: `climate-assistant-panel.js` (core) and `panel/` with the texts, the styles and the views (main, log, settings, room air, heating, events). Nothing changes for the user. The parts are loaded with the version in the address, so an update never mixes old and new files. (Das Panel ist in mehrere Dateien aufgeteilt; für die Nutzung ändert sich nichts.)
- Winter mode entity (issue 105): the option "The entity is the winter mode" in the general settings lets an on/off entity that is on in winter and off in summer drive the mode; Climate Assistant reads and switches it the other way round. (Option „Die Entität ist der Wintermodus“.)
- Schedules: two new kinds of day for time windows, "Last workday" (the last workday before a free day, e.g. Thursday before a Friday holiday) and "Last free day" (the last free day before a workday, e.g. Sunday). Their windows replace "Workdays" / "Free days" on those days. The days ahead are read from the Workday integration (`workday.check_date`), without it Monday to Friday count. Only tested with a simulated answer of the Workday integration. (Neue Tagesarten „Letzter Werktag“ und „Letzter freier Tag“ in Zeitplänen.)
- Fan speed, swing and horizontal swing can be set on the card of an air conditioner or ventilation (in the expanded card, next to the preset). (Lüfter und Schwenken auf der Karte einstellbar.)
- Boost: the service `climate_assistant.boost` (and the button "🔥 Boost 30 min" in the expanded card of a radiator) raises the target by 2 K (or to the given temperature) for 30 minutes (or the given duration) and then sets it back; a target set by hand in the meantime stays. (Boost-Service und Knopf auf der Karte.)
- Periods of summer and winter mode are recorded and shown in the general settings (the last ones with start, end and days). (Zeiträume von Sommer-/Wintermodus werden erfasst und angezeigt.)
- Electric floor heating (issue 105): the new settings page "Electric" holds any number of electric heaters, each a `climate` entity (its target is set) or a `switch` / `input_boolean` with a temperature sensor (Climate Assistant switches it itself: two-point control with a hysteresis, at least 5 minutes between two switchings, off without a sensor value). Each heater has its own time windows (one of the heating plans, with its day types such as workday, free day, last workday), its own presence (persons / device trackers: nobody home = setback, without a choice the away mode of the house counts) and can use a PV surplus (a power sensor above a limit raises the target, off 20 % below the limit). Summer mode switches it off, vacation mode sets the setback. The current state with the reason is shown on the page and as cards in the section "Electric heaters" of the overview; switching and a new reason (window, setback, away, PV surplus ...) are written to the activity log. Only tested with simulated devices. (Neue Einstellungsseite „Elektro“: elektrische Fußbodenheizungen mit eigenem Zeitplan, Anwesenheit (Personen/Device-Tracker) und PV-Überschuss; climate-Entity oder Schalter mit Temperatursensor.)
- Room data export (settings → Backup → "Export room data"): downloads the recorded series of the rooms (temperature, target, valve, windows, air, heat-up of the last week) as a JSON file without the activity log, to check the room evaluation with real data or to report a problem; websocket command `climate_assistant/export_room_data` (admins only). (Export der aufgezeichneten Raumdaten als Datei, ohne Protokoll.)
- Room evaluation, checked with the exported data of a real house: "Comfort" now counts the time the room was **not too cold** (more than 1 K below the target); a room that keeps its heat after a setback is no longer called uncomfortable. "Too warm" is shown separately (with a hint at 50 % and more, without points off). The first 2 hours after a rise of the target are not judged (the heat-up time covers them). "Target not reached despite an open valve" needs a target that was steady for 3 hours and at least 12 samples; the heat-up time is shown from 3 observations (two thermostats of a room count each observation once). (Raumauswertung mit echten Daten geprüft: Komfort zählt nur „nicht zu kalt“, „zu warm“ separat, Aufheizphase wird nicht bewertet.)
- A cooling-only air conditioner ("Use for cooling only") is now left alone in winter mode too: it is no longer switched off and kept off. Summer/winter mode, schedules and away mode do not touch it any more (issue 105). (Eine Klimaanlage „nur zum Kühlen“ wird auch im Wintermodus in Ruhe gelassen und nicht mehr ausgeschaltet.)
- Boiler settings: without an integration of the boiler, temperatures (outdoor, flow, hot water) can come from `number` and `input_number` entities, the hot water and circulation state from `switch` and `input_boolean` entities, and values (curve, cut-off, minimum flow) from `input_number` (issue 105). (Heizungs-Einstellungen: Eingabehelfer und Schalter wählbar, wenn es keine Integration der Therme gibt.)


### Fixed
- Comfort settings: the general choice for the night no longer lists "Rate like the day" twice (the empty default entry is only there for a room, where it means "as general"). (Doppelter Eintrag bei „Nacht“.)
- Room evaluation: a window that is open (or tilted) right now counts with its whole time so far, also when it was already open at the start of Home Assistant; before, an opening was only recorded when the window was closed again, so a window tilted for a day did not show in "Windows". The note for such a window no longer calls it forgotten but says it was open for over 2 hours and can be ignored if intended. (Dauerhaft gekipptes Fenster in der Raumbewertung.)
- Own weather station: derived temperatures of the device (feels-like, dew point, wind chill, humidex ...) are no longer taken for the outdoor temperature; the readings of the station are listed in a tidy grid without the device name in front and without unavailable values.
- Room size: rooms smaller than 2 m² (a bathroom of 1.29 m²) can be saved; the smallest accepted size is 0.5 m² (saving failed with "not a valid value at room_loads.….room_area"). (Kleine Räume speichern.)
- Panel: errors while saving the sidebar title or the card switch are shown (a short message) instead of being swallowed; Escape from another Home Assistant dialog or from a text field no longer leaves the view of the panel or card; a second start of the panel can no longer overwrite the subscription of the first.
- Shutters: the delays (shading, un-shading) start afresh after a manual pause, a ventilation phase or an open window instead of counting from a moment long before; the same for awnings after a lock or pause. TV shading accepts a full circle (0 to 360) and a power threshold of 0.
- Boost: a boost of a device that was taken out of the settings no longer leaves an empty device record behind.
- Room balance: a room with 0 % comfort and an open valve is now recognised as undersupplied.
- Heating recommendations: a reset does not forget the original value of a setting whose entity is unavailable at that moment.
- Electric floor heating: a thermostat that rounds the target to its step is no longer set again every minute.
- Awnings: rain sensors with the states "rainy" and "pouring" are recognised.
- Manifest: `sun` and `weather` are after-dependencies (they are read).
- CI: runs once per push (through the release workflow) instead of twice; ESLint is pinned to a version; the release notes are cut at the exact version heading.
- Start-up and reload: a failed setup now takes the sidebar panel and the services back out, so a retry (reload) works without restarting Home Assistant; one failing step of the start-up no longer stops the others; panels that are open follow a reloaded integration instead of freezing; two quick saves of the settings are applied one after the other.
- Service `set_temperature` only accepts 5 to 35 °C (it took `nan` and `inf` and stored them).
- Importing heating data checks the tables inside the days (bins, rooms, observed sensors, electric, special) so a broken file can no longer break the heating page; older exports with fewer fields still import.
- README (English and German): the menu paths follow the current settings (General › Comfort & windows, Rooms, Heat generator).
- Awning settings: the pickers for the wind, brightness and indoor sensor no longer offer weather entities, which the backend rejected (saving the whole configuration failed). (Markisen-Auswahl.)
- Electric heating: a heater card without an entity no longer makes saving fail; it is left out until an entity is chosen.
- Shutters: the lock-out protection no longer drives a shutter back up when the integration itself closes it to the ventilation position at the daily closing time.
- Shutters: a schedule that runs over midnight (e.g. 07:00 to 02:00) no longer cancels the sunset position because of yesterday's closing time.
- Awnings: wind and rain retract at once even while the awning is still moving or was just extended by hand (that no longer starts a manual pause during a lock); a shorter wind lock no longer shortens a longer rain lock.
- Heating history from the recorder: sensors that did not change inside the window now have their value from its start (the start state is requested); a hot water active entity is used like live; hours after a gap in the statistics give no tank rise; today's hours are not approximated.
- Heating analysis: a gas meter that only updates every quarter of an hour or hour no longer loses its consumption to the jump limit (the limit now follows the time since its last update).
- Radiator settings: with a room size entered but no radiator data yet, the hint no longer asks for the room size again; it says that the radiator type with its dimensions (or the standard output) is missing. (Hinweis bei Raumgröße ohne Heizkörperdaten.)
- Room evaluation: times with the thermostat switched off are no longer rated as "too cold" (can be turned off in the comfort settings). (Zeiten mit ausgeschalteter Heizung zählen nicht mehr als zu kalt.)
- Activity log: lines repeated on every restart or reload of the settings (startup check, heating plan active/inactive, sent commands, retries) are dropped first when the log is full. Before, saving the settings ten times in a few minutes filled the 300 entries with them and wiped everything else, such as the shutter moves of the evening. (Aktivitätsprotokoll: wiederholte Startzeilen verdrängen keine anderen Einträge mehr.)
- The room height may be as low as 1.5 m (an attic room of 1.91 m could not be saved: "not a valid value at room_height"). (Raumhöhe ab 1,5 m erlaubt, z. B. Dachschräge.)
- Sunset move: a day only counts as done when the shutter was really moved (or deliberately skipped because of the closing time). A marker written by an older version when the move was merely queued (and then lost in a restart) no longer blocks the move: after the sunset and before the daily closing time the shutter is moved to the sunset position when it is found more open. (Sonnenuntergang: Ein alter Tagesvermerk blockiert die nachträgliche Fahrt nicht mehr.)
- The device filter of the log is a plain drop-down again with an arrow, like the category filter: with many devices it had turned into a search field without an arrow, from which the chosen entry had to be deleted to see everything else; drop-downs also draw their own arrow now. (Der Geräte-Filter im Protokoll ist wieder ein normales Dropdown mit Pfeil.)
- Room evaluation: "target not reached despite an open valve" no longer counts the 2 hours after a window was closed (the cold room is the window's doing, not the heating's), is worded as a share of the time the valve was wide open (with the share of the total time), and costs fewer points when the sample is small (full weight from 6 hours of open valve). The airing advice no longer contradicts the window warning: with a window left open too long it says to air briefly and fully instead of longer; it also tells apart humid air, CO2 and too dry air (then: air less). (Raumauswertung: Sollwert-Signal ohne die 2 Stunden nach einer Fensteröffnung, klarer formuliert und bei kleiner Stichprobe weniger gewichtet; Lüftungshinweis widerspricht der Fenster-Warnung nicht mehr.)
- Shutters at sunset: a "drive at sunset" that was queued but not yet made (window open, position unknown after a restart, restart at that very moment) is kept until it is made; the day only counts as done once the shutter moved. Before, the day was marked done when the move was queued, so a restart in between lost it. (Rollläden bei Sonnenuntergang: eine vorgemerkte Fahrt geht auch bei einem Neustart nicht mehr verloren.)
- The panel stayed empty in the 0.58.0 betas: Home Assistant gave the panel its data before the (now split) panel code had defined the element, so the start never happened. The element is now defined at once and builds itself when the parts are loaded. (Das Panel blieb in den 0.58.0-Betas leer; behoben.)
- The panel no longer stays empty when the integration does not answer (for example while it is still starting): after 20 seconds it shows the message with the retry button. (Das Panel bleibt nicht mehr leer, wenn die Integration nicht antwortet: nach 20 Sekunden erscheint die Meldung mit „Erneut versuchen“.)
- The recorded room air history (humidity, CO2, VOC) was lost at every Home Assistant restart; it is now loaded again. (Der Luftverlauf ging bei jedem Neustart verloren.)
- With an external temperature sensor the offset correction no longer fights the humidity boost. (Offset-Nachregelung arbeitet nicht mehr gegen den Feuchte-Boost.)

## [0.57.1] - 2026-12-10

### Fixed
- Shutters in the ventilation position no longer move because of a Home Assistant restart. For the first 3 minutes after the start the app does not end a ventilation position (a window contact often reports a stale "closed" right after a restart) and does not take a different reported position for a manual move. After that everything is checked once again with the settled values, so a window that is really closed still brings the shutter back. (Rollläden in Lüften-Stellung fahren nach einem HA-Neustart nicht mehr: 3 Minuten lang wird die Lüften-Stellung nicht beendet und keine manuelle Bedienung erkannt, danach wird neu bewertet.)

## [0.57.0] - 2026-12-09

### Added
- Measured electric heating (for example an electric underfloor heating with a Shelly that only reports its power): in the "Heat load" tab each room has a field "Electric heating: power sensor". The app records the energy per day, adds the highest power seen to the heating output of the room in the comparison with the heat load, and shows a card "Electricity for heating" on the heating overview (kWh of the last 7 days, today, peak and the cost). It cannot control the heating. A new price "Electricity price" (fixed in € per kWh or a sensor, like the gas price) is in the general settings. (Gemessene Elektro-Heizung: Leistungssensor je Raum im Reiter „Heizlast“, Strom-Karte auf der Heizungsübersicht und ein Strompreis in den Einstellungen.)
- "Rooms & analysis": a comparison of days with and without the electric heating of a room: how far the valves of the room's thermostats were open (and the weather), the electricity a day and its cost, and what a kWh of heat costs from electricity compared with gas. The gas is only measured for the whole house, so this stays a rough guide and says so.

## [0.56.1] - 2026-12-09

### Fixed
- The area of the underfloor heating (0.56.0) vanished from the field when saving: the panel did not send it to the server. It is saved and shown again now. (Die Fläche der Fußbodenheizung verschwand beim Speichern aus dem Feld.)

## [0.56.0] - 2026-12-09

### Added
- Underfloor heating that is regulated mechanically (for example by a return temperature limiter, "RTL", in a bathroom next to a towel radiator) can be entered at the radiator of the room: its area in m². It heats independently of the thermostat, so the app cannot control it, but it is taken into account: about 40 W/m² (a rough guide) are added to the radiator output in the comparison with the heat load (heat load tab and radiator settings), and the share of "burning while the valves are shut" is not rated red any more (the card, the hint and the verdict say that part of it is intended). (Mechanisch geregelte Fußbodenheizung (z. B. über einen RTL) kann am Heizkörper des Raums mit ihrer Fläche angegeben werden: grob 40 W/m² gehen in den Vergleich mit der Heizlast ein, und „Brennt bei zu Ventilen“ wird dadurch nicht mehr rot bewertet.)

## [0.55.1] - 2026-12-09

### Fixed
- Heat load tab: while parts of the calculation are still missing (for example the length of the outside wall), the heat load is too low, so "radiator at 55 °C flow: 1300 W = 381 % of the heat load" looked like a green all-clear. The comparison is now grey and marked "provisional" until the calculation is complete, then it is coloured as before. (Der Vergleich Heizkörper zu Heizlast ist grau und „vorläufig“, solange die Berechnung unvollständig ist.)

## [0.55.0] - 2026-12-08

### Changed
- The heating page is tidier. The overview now starts with one verdict line (green, amber or red, from the four ratings, with the open tasks and recommendations and a button to them), followed by four rating cards and, side by side, the to-dos with the weekly report and the daily gas chart. The recommendations, the what-if calculation, the measures and their effect now have their own tab "Improve"; the building, the data checks, the export and the backup their own tab "Building & data". The folding groups are gone, the hot water share lives on the hot water tab, the live header is more compact, and on a phone the page no longer runs wider than the screen. (Heizungsseite aufgeräumt: Ampel-Zusammenfassung, vier Kennzahlen, eigene Tabs „Verbessern“ und „Gebäude & Daten“, kompakterer Kopf, auf dem Handy keine seitliche Verbreiterung mehr.)

## [0.54.1] - 2026-12-08

### Added
- Tests only, no change in behaviour: websocket command tests and tests of the edge cases of the manager, heating analysis, shutters, monitor and sensors (settings round trip, rights, export/import, reset, history, heating, subscriptions), tests of the setup and unload of the integration, its services and the options flow, unit tests of the panel's heat load calculation and settings handling, browser tests of the panel with a mocked Home Assistant (Playwright: a tour through every page in English and German, clicking through all settings tabs, the heating page and the log, saving and discarding), and a coverage gate (at least 97 %) in the CI. (Nur Tests: Websocket-, Setup-, Service-, Panel- und Browser-Tests sowie eine Mindest-Testabdeckung in der CI.)

## [0.54.0] - 2026-12-08

### Changed
- The room heat load has its own settings tab "Heat load" now, with one card per area of Home Assistant (a thermostat without an area counts as a room of its own). A switch per room decides whether it enters the calculation: rooms with a thermostat are on by default, areas without one (garage, driveway, laundry cellar ...) stay off until you switch them on, and a room with a thermostat can be switched off. Each card holds room size and height (for a room with a thermostat these are the same values as in the radiator settings, so a change in either place shows in both), the figure from a heat load report, outside wall, windows, wall construction, glazing, ceiling and floor, and the result next to the radiators of the whole room. The analysis and the comparison with the measured heat load only count the switched-on rooms. The block is gone from the individual thermostat editor, and values entered there are taken over. The result updates as soon as a field is left. (Eigener Tab „Heizlast“ mit einem Kasten je Bereich aus Home Assistant und einem Schalter, welche Räume in die Berechnung einfließen.)

## [0.53.1] - 2026-12-08

### Fixed
- Entity search fields: the result list was the browser's own drop-down, which could span the whole screen. It is now the panel's own list under the field: as wide as the field, at most about 240 px high, with the first 40 matches (a note says how many more), several search words (all must match), arrow keys, Enter and Escape. Pasting an entity id still works. (Die Trefferliste ist jetzt kompakt und so breit wie das Feld.)

## [0.53.0] - 2026-12-08

### Changed
- Entity pickers: every long drop-down for entities in the settings (summer and vacation mode, presence, sensors, outdoor and flow sensor, price sensor, window sensors, shutters and so on) is now a search field. Type part of a name or an entity id and only the matches are offered, or paste an entity id (also one the list does not show). The choice works as before. (Lange Entity-Listen sind jetzt Suchfelder: tippen filtert, Entity-IDs lassen sich einfügen.)

## [0.52.3] - 2026-12-08

### Changed
- HACS now installs and updates from the `climate_assistant.zip` attached to each release (`zip_release` in `hacs.json`) instead of the source archive of the repository. Installations through HACS are therefore counted by GitHub's download counter. Nothing changes for you; update as usual. (HACS lädt jetzt die ZIP-Datei des Releases; dadurch zählt der Download-Zähler auch HACS-Installationen.)

## [0.52.2] - 2026-12-08

### Added
- More badges in the README (English and German): HACS custom repository, minimum Home Assistant version, CI status, last commit, open issues, license, languages and sidebar panel, next to the release, download and star badges. (Weitere Badges in der README.)

## [0.52.1] - 2026-12-08

### Added
- Download counters: the README (English and German) now shows badges for the latest release, the total downloads, the downloads of the latest release and the stars. Each release gets the integration attached as `climate_assistant.zip`, which is what the download counters count. (Download-Zähler in der README; jedes Release enthält jetzt eine `climate_assistant.zip`.)

## [0.52.0] - 2026-12-06

### Added
- Observed rooms: for rooms without a controlled radiator (e.g. a laundry cellar whose valve stays shut) you can add a temperature sensor in the general settings. The room appears in a separate "Observed" block on the main page with its current temperature and a cold notice below 10 °C (mould / frost risk). (Beobachtete Räume ohne Heizkörper-Steuerung, z. B. der Waschkeller.)
- Buffer effect in the heating analysis: the room's daily mean is recorded next to the outdoor and the house temperature. The analysis shows a graph and the temperature share (room − outdoor) ÷ (house − outdoor) over days with at least 5 K difference, with an interpretation (almost like outdoors / buffers noticeably / almost as warm as the house). It is a guide, not kWh. The data is part of the export / import of the heating data. (Pufferwirkung ungeheizter Räume in der Auswertung.)
- Optional room heat load from building parts: in the device editor (below the radiator block) you can enter the length of the outside wall, the window area, the wall construction (preset or own U value), the glazing and what the ceiling and floor border on. The integration calculates the room's heat load at −12 °C / 20 °C (walls, windows, ceiling, floor, ventilation at 0.5 air changes per hour) and compares it with the radiator output at 55 °C flow. In the analysis a new block lists all rooms (load, W/m², radiator, coverage) and, once every room is complete, compares the sum with the measured heat load of the house. If you have the room heat load from a report (heating contractor, DIN EN 12831 program), enter it as a figure in watts: it replaces the calculation and is compared the same way. The calculation gives guide values, not a standard (DIN EN 12831) result. (Optionale Raum-Heizlast aus Wänden, Fenstern, Decke und Boden mit Vergleich zu Heizkörper und gemessener Hauslast.)

## [0.51.5] - 2026-12-06

### Fixed
- The outdoor temperature graph in the header looked jagged and thick because the raw sensor values are noisy; they are now averaged into 30-minute buckets and the scale spans at least 4 degrees, so the line is as calm as the room temperature line. (Die Außen-Linie war zu dick und zackig.)

## [0.51.4] - 2026-12-06

### Fixed
- The outdoor temperature graph in the header was drawn smaller than the room temperature graph (its width was squeezed, which also shrank its height); both are now the same size. (Der linke Graph im Kopfbereich war zu klein.)

## [0.51.3] - 2026-12-06

### Fixed
- The progress bar of "Unlocking the analysis" ran from green to red; it now runs from red (nothing set) to green (all set). (Der Farbverlauf der Freischaltungs-Leiste war verkehrt herum.)

## [0.51.2] - 2026-12-06

### Fixed
- Energy price sensor picker: the filter was too loose and listed power sensors. It now offers only entities with a money or per-kWh unit (€, EUR, ct, €/kWh, ...), the `monetary` device class, or a price-like name (price, preis, tarif, tariff, cost). Power, energy, voltage and temperature sensors are left out. A new "Show all sensors" checkbox lists everything as a fallback, and the current value with its unit is shown next to each entry. (Die Auswahl zeigt jetzt nur noch Preis-Sensoren; mit „Alle Sensoren anzeigen“ gibt es die komplette Liste.)

## [0.51.1] - 2026-12-06

### Fixed
- Energy price sensor picker: it only offered entities with a plain numeric state, so price sensors (e.g. with a decimal comma or text state) were missing. It now lists all sensors / number entities that are available, plus unavailable ones whose name looks like a price, and shows the current value next to each; a decimal comma is understood. (Die Auswahl zeigte nur Zahlen-Entitäten; jetzt werden alle verfügbaren Sensoren mit ihrem Wert angeboten.)

## [0.51.0] - 2026-12-06

### Added
- Energy price from a sensor: in the general settings, next to the fixed price per kWh, you can now pick a sensor / number entity with the current price (e.g. a dynamic tariff). It takes precedence over the fixed price, values in ct/kWh are converted to €, and the fixed price is the fallback when the sensor is unavailable. (Der Energiepreis kann jetzt auch aus einem Sensor kommen; er hat Vorrang vor dem festen Preis.)

## [0.50.1] - 2026-12-06

### Fixed
- To-do list and markers: the "Done / Later / Not correct" buttons and "delete marker" did nothing, because the commands used the field name `id`, which Home Assistant reserves for the message number. They now use `task_id` / `marker_id`. (Der Task-Status und das Löschen von Markern funktionierten nicht; jetzt behoben.)
- External temperature push: the thermostat setpoint stayed shifted by the room/thermostat difference until the next change; it is now reset right after the first successful push.
- Rounding heuristic: it also discarded legitimate quick setpoint changes made by hand; it now only compares against values the integration sent itself.
- A failing external-temperature push is no longer retried every minute (throttled).
- Weather forecast: tomorrow's entry is now found when the weather entity reports UTC time stamps.
- Heating data import is validated thoroughly (types of days, markers, tasks) and leaves the existing data untouched on error.
- Outlier alert: checked once a day from 08:00 on (not only at exactly 08:00).
- Diagnosis: the "x of y rooms" count no longer includes rooms without heating time.

## [0.50.0] - 2026-12-06

### Added

- **Tidier overview**: the heating overview is sorted into four folding groups (Today & week, Improve, Building & history, Data & report); the open groups are remembered.
- **To-do list** "What you can do now": all findings of the analysis (recommendations, anomalies, balancing, radiators that are too small, windows open for long) in one list sorted by expected benefit. Each item can be set to Done, Later (comes back after 7 days) or Not correct; the choice is stored for all devices and can be brought back.
- **Unlocking the analysis**: a progress bar shows which entries are still missing (room sizes, radiator data, building standard, price, weather entity, notification target) with a button that jumps to the setting.
- **How good are the estimates?**: the extrapolation from the four weeks before is compared with the actual consumption of the last weeks (mean error), and the degree days of your own location are measured as soon as there are 330 days of data.
- **Own assumptions** (settings, General): degree days per year, seasonal performance factor of a heat pump, CO₂ factor and saving per Kelvin of room temperature replace the guide values in the estimates.
- **Data backup**: the collected analysis data (days, notes, to-do choices) can be exported and imported as a file, and the measured room values can be reset (for example after a radiator was replaced).

### Changed

- The to-do list replaces the separate block of anomalies in the overview (they are items of the list now).

## [0.49.0] - 2026-12-06

### Added

- **What if?** (Overview): enter a change of the flow temperature and/or the room temperature and see the estimated effect on heating energy per year (and on costs with a price), with a warning if the change is larger than the reserve of the radiators.
- **Measures and their effect** (Overview): note what you did (radiator replaced, window sealed, ...) with a date; the card compares the consumption per degree day in the 14 days before and up to 14 days after, corrected for weather.
- **Hot water** (Hot water tab): usage profile over the day (when hot water is made) and a hint when the circulation pump runs 14 hours a day or more.
- **Building** (Overview): the measured heating limit (the outdoor temperature below which the house really uses heat) checked against the cut-off of the boiler, a key figure in kWh per m² and year with an energy-certificate class, the rooms to improve first and a planning aid for a heat pump (electricity need and the part solar power could cover directly). All guide values.
- **Alert for consumption outliers**: each morning at 8 the day before is compared with what the weather needed; if it was far above (at least 1.5 times and 8 kWh more) a message goes to the notification target, once per day.
- **Data basis** (Overview): how much data each kind of figure rests on and whether that is enough yet.
- **Report**: save the monthly values, room values and recommendations as CSV or print them (as PDF).

## [0.48.0] - 2026-12-06

### Added

- **Hydraulic balancing hints** (Rooms & analysis): from the mean valve opening of each room: which rooms to throttle first (valve hardly open) and which to give more flow afterwards (valve almost always wide open).
- **Radiator replacement and low temperature** (Radiators): how many rooms get warm at 35, 45 and 55 °C flow on the coldest days and which do not, and for rooms that are too small for 55 °C the rated output they would need with a suggested type and length.
- **Forecast for tomorrow** (Overview, needs a weather entity under General): expected heating energy from the degree days, the flow temperature the most demanding room would need and a note when it gets much colder.
- **Costs and CO₂** (weekly report, needs a price per kWh under General): cost of the last 7 days and a CO₂ guide value (natural gas or the electricity mix for a heat pump); per room as a share by heat load in the room comparison.
- **Shutters and sun** (room behaviour): mean valve opening with a shutter down for the sun against without (not corrected for the weather).
- **Ventilation habits** (room behaviour): mean time a window is open per opening, with a hint for permanent airing against short bursts.
- **Anomalies** (Overview): rooms that heat up much slower or whose valve is open much more in the last 3 days than in the 14 days before.
- **Room comparison** (Rooms & analysis): heat load per m², cooling time, share too cold and cost per week side by side.
- **Year comparison** (Overview): a month against the same month a year earlier per degree day, as soon as both exist.

## [0.47.1] - 2026-12-05

### Changed

- Two thermostats in the same room (same area) share the room size and height: when one has them and the other none, the settings fill the fields in (with a note; they are stored with "Save"), and entering the values on one thermostat hands them on to the others of the room that have none yet.

## [0.47.0] - 2026-12-05

### Added

- **Heating curve advice from the radiators** (tab Radiators): compares the flow temperature now with what the most demanding room needs and names the reserve, with a note about the coldest days; says so if the flow is too low for the tightest room. Not shown while single rooms were too cold.
- **Rough savings estimate** from that reserve (about 0.4 to 0.7 % of heating energy per degree for a gas boiler, 2 to 3 % for a heat pump, with 3 K kept as a safety margin), as a range in kWh per year. A guide only.
- **Room behaviour** (tab Rooms & analysis), measured from operation: mean valve opening (hardly open or almost always wide open), heating-up rate in K/h and minutes per Kelvin (with a preheating hint; schedules are not changed), cooling time constant at night with a closed valve (flags rooms that cool strikingly fast or keep their heat well) and the time and number of times a window paused the heating. The new values are collected from now on and need a few days of data.
- **Weekly report** (tab Overview): the last 7 days against the 7 before, corrected for weather by degree days, rooms that stayed too cold and the open recommendations.

## [0.46.1] - 2026-12-05

### Added

- The analysis "Rooms: does the heat arrive?" now uses the radiator values: for every room that stayed too cold with a wide open valve it compares the output of its radiators at the flow temperature of that moment with the estimated demand at the outdoor temperature of that moment. It says whether the radiator is too small (with the flow temperature that would be enough, or that it is not enough even at 75/65 °C) or enough by calculation (then the cause is more likely air, the valve or balancing), and adds a summary line. Rooms without radiator data get a hint to enter it.

## [0.46.0] - 2026-12-05

### Added

- A new tab **Radiators** in the heating card evaluates all rooms at once: for every room the output of its radiators at the current flow temperature against the estimated heat demand (as a coloured bar with the share in percent), the flow temperature the room needs now and on the coldest days, and a summary (which room limits the flow temperature, which radiators are too small even at 75/65 °C or below the demand now, which are generously sized so that a low flow temperature is possible). Rooms that cannot be evaluated yet are listed with what is missing (radiator type or size, room size, building standard). It uses the same estimate as the settings dialog.

## [0.45.2] - 2026-12-05

### Changed

- The radiator type drawings now show the cross-section from above like the manufacturer sketches (wall at the top, room at the bottom): the panels as bars and the convector fins as square-wave (∏∏∏) sheets behind them, and the tiles fill the whole width.

## [0.45.1] - 2026-12-05

### Added

- A Shelly Gen1 thermostat can be given its external temperature without any YAML: choose "Automatic: Shelly Gen1" and Climate Assistant calls `/ext_t?temp=` at the address that the Shelly integration knows (with its login, if there is one). Only for Gen1 devices; other Shelly devices and other integrations still use a number entity or a service such as a `rest_command`.

## [0.45.0] - 2026-12-05

### Added

- **External temperature straight into the thermostat.** For each radiator thermostat you can choose where Climate Assistant hands over the temperature of its external sensor: a number entity (for example "External temperature" of a Zigbee/MQTT thermostat) or a service such as a `rest_command` (it is called with `temperature`, which fits the Shelly Gen1 `ext_t` commands many people already use). The value is sent about every 5 minutes (and again after 15 minutes if unchanged). The thermostat then regulates by the real room temperature and Climate Assistant no longer shifts its setpoint. If the value does not arrive for 30 minutes, the setpoint is shifted again as before.

## [0.44.1] - 2026-12-05

### Fixed

- A thermostat that keeps only whole degrees (e.g. a Shelly TRV) reports the shifted setpoint of an external sensor, say 18.5, back as 18 a few seconds later. That rounding was taken for a wish of yours, so the wish drifted down by a little every day. A setpoint that differs by at most 1 °C within two minutes of our own command is now taken for the rounding of the device; real changes on the device are still adopted.

## [0.44.0] - 2026-12-05

### Added

- **Radiators.** For each radiator thermostat (TRV) you can choose the design of the panel radiator with a schematic drawing of every type (10, 11, 20, 21, 22, 30, 33; plates and convector fins seen from above), its height and length, and optionally the rated output from the data sheet. The panel shows the estimated output at 75/65 °C and at the current flow temperature (EN 442, exponent 1.3). A bathroom towel rail is a type of its own (drawing, height and width; its output is only a very rough estimate, the rated output from the data sheet is better). The estimate comes from typical catalogue values (makers differ by about 10 to 15 %); a rated output you enter replaces it. 
- **Heat demand of a room.** Under General you choose the building standard (old, standard, new/well insulated); for each radiator you can enter the size and height of the room. From that the panel estimates the room's heat demand (on the coldest days and at the current outdoor temperature), compares it with the output of all radiators in the room at the current flow temperature, and says which flow temperature the room would need. Once there are at least 7 cold days (and about 50 degree days) of measured data, the heat load of the whole house comes from the measured heating energy per degree day (at the efficiency of the generator: gas about 0.9, heat pump about 3 times the electricity) and is shared among the rooms by size; until then, and while some rooms have no size, the building standard gives a flat estimate. It is a rough guide, not a heat load calculation (sun and inner gains are inside the measured value). All of this is only displayed, it does not change any control.

## [0.43.9] - 2026-12-03

### Fixed

- An air conditioner marked "Use for cooling only" is no longer reported as "not reachable" while Climate Assistant leaves it alone (winter mode, or summer without a plan for it): units that are switched off at the plug or whose cloud does not answer when idle no longer raise a false alarm. In summer with a cooling plan it is still reported.

## [0.43.8] - 2026-12-03

### Changed

- The two charts "Most open valve / Flow by outdoor temperature" are easier to read: the value stands above each bar, the temperature steps are labelled as ranges (4…6), the axis with its guide lines is on the left (no longer hidden behind the bars), and the flow chart starts near its lowest value instead of 0 so the differences are visible.

## [0.43.7] - 2026-12-03

### Added

- Without a state sensor of the boiler (and without "hot water active") heating and hot water cannot be told apart: all consumption now counts as heating energy, so "energy per degree day" and its rating work with just a gas meter or pulse sensor. The card then says "incl. hot water"; the hot water share stays hidden.

## [0.43.6] - 2026-12-02

### Added

- "Gas today" is rated green to red, too: the heating energy so far is compared with what the same weather needed on your earlier days (scaled to the time of day). Shown from noon on and once there is enough history of your own.

## [0.43.5] - 2026-12-02

### Added

- Energy per degree day is rated with a rough fixed guide (gas boiler 1.5 to 6 kWh, heat pump 0.5 to 2) until there are enough days of your own to compare with.

## [0.43.4] - 2026-12-02

### Added

- The hot water share on the heating page has a green-to-red rating, too (green up to 25 %, red from 50 %; a rough guide).

## [0.43.3] - 2026-12-02

### Fixed (review of the whole repository)

- **Air conditioners.** On vacation or when nobody is home a cooling unit is no longer switched off or put to the
  heating setback: it keeps cooling at the "away" temperature. The offset of a room sensor no longer applies in summer
  mode. A cooling-only unit follows its summer variants, window-open switches it off, and fan, swing and preset are
  sent as soon as the unit is on (also after a compressor-protection wait). Stale sensors, ranges and extras of
  a removed plan are cleared, removed devices lose their timers, one failing unit no longer stops the others. The
  heat/cool range keeps the limits of the device, PV preference has a hysteresis, the runtime counts auto and fan
  operation. The filter reminder is also held back right after a restart.
- **Heating analysis.** Consumption over a gap of missing samples (a restart, a sensor that was away) is counted
  instead of lost; "today" is 0 when there is no row for today; cubic-metre meters use the set kWh per m³; a
  recommendation is only offered as "Apply" when it is one step away from the current value; pulses are counted
  before Home Assistant has fully started; changing the generator type reloads the integration so the sensor names follow.
- **Shutters.** Shading and the end of ventilation do not close in front of a door contact that does not answer.
- **Settings.** Contradicting limits (lowest above highest target or outdoor temperature) are refused when saving; older
  heating plans keep their air conditioner part; a failed setup leaves no listeners behind.
- **Panel.** A failed load of the settings shows an error with a retry instead of an empty configuration that could be
  saved over the real one; a backup import repairs wrong shapes and now includes the heating settings and the
  away temperature; a second click on "Save" while saving is ignored; the sun sides of a shutter are filled in when the
  direction is entered (not on every key); air conditioner floors and the device section follow the real device type;
  new texts for drying, fan, defrosting and preheating; plan names are limited to 64 characters.

## [0.43.0] - 2026-12-02

### Added (air conditioners)

- **Radiators and air conditioner not against each other.** For an air conditioner you name the radiators (TRVs) in the same rooms and when they wait (while it cools, while it heats, both, never): they are set to their setback temperature, their wish is kept and applies again when the air conditioner is off. The card of such a radiator shows "waits".
- **Compressor protection.** A change of the mode (heat, cool, off) is held back until the air conditioner has run, or been off, for the minimum time (default 5 minutes each, 0 = no protection). Switching off because of an open window is exempt.
- **Two setpoints** for the modes heat/cool and auto (`target_temp_low` / `target_temp_high`): a variant has a lower (heating) and an upper (cooling) target; it is sent when the device offers them.
- **Outdoor temperature limits per variant** ("only from ... / only up to ... °C"): cooling from 24 °C, heating up to 10 °C, so the air conditioner changes with the weather. If no variant fits, it goes off (if so set).
- **Away mode for cooling.** An air conditioner that cools is raised to the "cooling while away" target (default 28 °C, in the presence settings); it returns to its target when someone is home.
- **Preset per variant** (eco, boost, sleep ... as the device offers).
- **Dry mode with humidity:** with a humidity sensor and a target the unit dries down to it, goes off and starts again 3 points above.
- **Solar power as a preference.** A variant can go a number of degrees further (cooler when cooling, warmer when heating) while a solar sensor shows at least a given power. It is never a condition: without a surplus, for example when the electric car takes it, the normal target holds and it is cool anyway.
- **Limits of the target** per air conditioner (never below / above) and **operating hours:** the card shows the operation today, and a reminder "clean the filter" appears after a chosen number of operating hours (button "Filter cleaned" resets it).

### Changed

- **Away mode** raises an air conditioner that cools (before it left it alone).

## [0.43.2] - 2026-12-02

### Added

- **Ratings on the heating page, green to red.** The key figures that can be rated now show it: the value is coloured and a small green-yellow-red scale below shows where it lies, smoothly, with no hard limits. *Energy per degree day* is rated against the earlier days of the range (up to 15 % less is green, from 25 % more red; needs a week of earlier data); *runs per day* by their number and length (up to 4 runs and from 20 min per run is green, from 20 runs or under 4 min red); *running with shut valves* from 5 % (green) to 35 % (red). The scale's tooltip explains it. "Energy today" and the hot water share have no good or bad and stay neutral.

## [0.43.1] - 2026-12-02

### Added

- **Type of the heat generator** (Settings › Heat generator › Heating): gas boiler (default), heat pump (air, ground, water) or other (district heating, oil, pellets ...). It decides what is counted and how it is called: with a **heat pump** the meter is the electricity meter ("Electricity today", "Electricity per degree day", "Compressor starts per day", "Runs with shut valves", "Electricity meter" tab), the pulse sensor takes the energy per pulse in kWh (instead of cubic metres and kWh per m³), the energy dashboard option is hidden, and the explanations and recommendations talk about the heat pump (long runs instead of cycling, flow temperature costs power). The home assistant sensors of the heating are called "Energy ..." instead of "Gas ..." (the same entities). With **other** the texts say "energy" and "runs". The analysis itself (flow, valves, rooms) is the same for all.

## [0.42.0] - 2026-12-02

### Added

- **Variants in air conditioner schedules.** An air conditioner schedule can have several variants (Add variant). Each variant has its own **season** (always, only in summer mode, only in winter mode = summer mode off), **mode**, **target temperature**, "switch off outside the time windows" and its own **time windows**. Example: variant 1 in winter mode: heat, 22 °C, weekdays 6-8; variant 2 in summer mode: cool, 24 °C, 12-18.
- **Summer mode and air conditioners.** An air conditioner that has a variant for the current season is not switched off by summer mode: it follows that variant (so it can cool in summer mode). Without a variant for the summer, summer mode switches it off like any thermostat; without one for the winter, it is left alone in winter mode. Switching between the modes changes mode and target at once (no detour through the other season's state).

- **Room temperature sensors per variant.** A variant can name the room temperature sensors the air conditioner regulates by (an indoor unit that serves three rooms: add the three sensors) and how they count: mean of the rooms, warmest room (cools until the warmest room has reached the target, too) or coolest room (heats accordingly). The device is guided by the external-sensor offset as before, now with the combined value; a sensor without a reading is skipped, and without sensors the device's own sensor counts.
- **Fan speed and swing per variant.** Fan speed, louvres (vertical / swing) and, if the device has it, horizontal louvres, each from the modes the device offers itself (the strength of the swing is whatever the device lists, for example "vertical", "horizontal", "both"). They are sent once when the variant starts; empty = leave as it is. A change by hand stays until the next variant starts.

### Changed

- An air conditioner schedule of the last versions (one mode, one set of time windows) opens as one variant that applies always; nothing changes in what it does. The next variant you add is offered for the season that has none yet.

## [0.41.3] - 2026-12-02

### Changed

- **Air conditioner schedules offer the modes the devices can do.** The mode list (cool, heat, heat/cool, auto, dry, fan) shows only what the chosen air conditioners support; a mode that only some of them offer is marked, and as long as no device is chosen all modes are listed. A stored mode that no chosen device can do stays visible with a note.
- **"Remove" on a schedule asks first** ("Really remove the schedule …?"); only "OK" removes it from the list. As before, the schedule is only gone for good when you press "Save".

### Fixed

- **An air conditioner schedule became a heating schedule when saved.** The panel sent every schedule that is not a shutter schedule as a heating schedule, so a new air conditioner schedule came back as "Heating" with the heating settings, and its mode and target were dropped. Each kind now keeps its kind. A schedule that was already saved wrongly has to be created again (Settings › Schedules › New air conditioner schedule).

## [0.41.2] - 2026-12-02

### Changed

- **Bigger device cards on big screens.** The cards of thermostats and shutters grow with the width of the panel: 316 px on a small screen, 360 px from 1280 px, 420 px from 1600 px (a 1920 px screen with the Home Assistant sidebar) and 500 px from 2200 px, with a larger temperature, buttons and text. A phone or tablet looks as before.

## [0.41.1] - 2026-12-02

### Fixed

- **The plan pill showed "No heating plan" for every device outside the time windows**, although plans were assigned (at night, for example). The pill now names the assigned plan(s) at all times: solid while a plan is active, with a dashed outline outside its time windows (tooltip: assigned plan, setback right now). "No heating plan" appears only for a device that is in no plan. For air conditioners the pill sits on the button of the running mode.

## [0.41.0] - 2026-12-02

### Added

- **Air conditioner schedules.** A schedule has a third kind besides heating and shutters: *air conditioner* (Settings › Schedules › New air conditioner schedule). It has the devices (only air conditioners), the **mode** inside the time windows (cool, heat, heat/cool, auto, dry, fan), a **target temperature** (empty = the temperature stays as it is), "switch off outside the time windows" and the time windows with weekdays or workdays / free days. This replaces the section for air conditioners inside the heating plans, which was in the last release only (a heating plan that already has such a mode keeps working).
- **New settings page "Air conditioning"** directly under "TRVs": the air conditioners with the same per-device settings (device type, cooling only, window contacts, sensors ...). A device moves between the two pages when you change its type.

### Changed

- **"Devices" is now "TRVs"**, in the sidebar and in the overview, which has a tab for air conditioning, too. Heating schedules offer only radiators, air conditioner schedules only air conditioners.
- **"Heating" is now "Heat generator"** in the settings sidebar (the tabs inside: Heating, Hot water, Gas meter).

### Fixed

- **Tests no longer depend on the day they run.** Some tests of the heating analysis only passed on 1 December 2026 (they mixed a fixed test day with the real clock); the clock of the analyzer is now fixed in those tests.

## [0.40.1] - 2026-12-02

### Changed

- **Sun left / right of the window is filled in from the location.** When you enter the direction of a window, "Azimuth left" and "Azimuth right" are filled in with where the sun can actually stand in front of the window at the location of your Home Assistant (latitude of the house, the sun's way over the whole year, above the minimum elevation, never more than 90 degrees to a side). Example at 52.5 degrees north: a window to the west-north-west (293 degrees) gets 90 on the left and 2 on the right, because the sun does not get further north than that. Fields that are empty show the same values as a hint, the diagram uses them, and you can still change them. Without a stored value the default is now 90 degrees (the whole half in front of the window; a sun exactly at 90 degrees only grazes it) instead of 80; sun positions that never happen at your location are irrelevant anyway because the minimum elevation already excludes them.
- **The minimum outdoor temperature for shading is filled in** as soon as an outdoor sensor is chosen (a stored value is kept). It depends on the latitude of your Home Assistant, as a rule of thumb: 18 °C around 50 degrees north, a bit warmer further south (20 °C at 40 degrees, 22 °C at 25 degrees), cooler further north (16 °C at 65 degrees). The empty field shows the same value as a hint.

## [0.40.0] - 2026-12-02

### Added

- **Radiators and air conditioners are told apart.** Each device has a type: recognised automatically (a device that can cool is an air conditioner, otherwise a radiator thermostat) and changeable per device (Settings › Rooms › thermostat › Device type; a heat pump that only offers "Heat" is set to air conditioner by hand). The card shows a small radiator symbol or, for an air conditioner, a snowflake with the label "Air conditioner"; the filter on the overview has a type filter (Radiators / Air conditioners).
- **Air conditioners in heating plans.** A heating plan has a section "Air conditioners in this schedule" (shown when the plan contains one): the mode inside the time windows (cool, heat, heat/cool, auto, dry, fan; or "like a radiator" = only the temperature, as before), its own target temperature (empty = the plan's target) and "switch off outside the time windows". Air conditioners can heat, too, so the mode is yours to choose.
- **"Use for cooling only".** For an air conditioner: in winter mode Climate Assistant switches it off and keeps it off (also when somebody switches it on); in summer mode it leaves it alone. Schedules and away mode do not touch it, and there is no window logic for it.

### Changed

- **Away mode** also lowers an air conditioner that is heating right now, like a radiator; one that cools or is off keeps its target (as before).

## [0.39.3] - 2026-12-01

### Changed

- **"Backup" is its own page** at the bottom of the settings sidebar (export and import of the settings) instead of a card on the general page.
- **The heating settings are split into three tabs:** *Heating* (integration, outdoor and flow temperature, boiler state, heating curve, cut-off, minimum flow, applying recommendations), *Hot water* (storage temperature and target, circulation pump, special function, "hot water active") and *Gas meter* (gas meter, pulse sensor, gas per pulse, energy per m³). The fields sit side by side on a wide screen.

## [0.39.2] - 2026-12-01

### Fixed

- **Gap in the header curves.** Where the history has a hole (Home Assistant was down, a sensor was gone) the line was already interrupted, but the filled area under it ran across the hole as a slanted band. The area is now interrupted, too, so a hole looks like a hole.

## [0.39.1] - 2026-12-01

### Removed

- **The "Default times" box in the shutter settings** (open / close on workdays and free days, positions when opening / closing). Shutters follow their schedules (Settings › Schedules); a shutter without a schedule is not moved by the clock (shading and ventilation still work). Stored default times and positions are dropped the next time the settings are saved; empty positions in a schedule mean open 100 % / closed 0 %. If you used the default times, put them into a shutter schedule ("Workdays" / "Free days").

### Changed

- **Order of the settings pages:** Overview, General, Schedules, Devices (thermostats), Shutters, Windows, Heating. The tabs of the overview follow the same order and are named like the sidebar entries (General, Schedules, Devices, Shutters, Windows).
- **Settings overview with tabs.** The overview of what can be set is split into tabs (General, Per thermostat, Per shutter, Windows, Schedules) instead of one long page; the rows about the removed default times are gone.
- **Windows page redesigned.** The settings (use the contacts of the room, tilt sensor threshold, door tolerance time, window warning) are tiles in a row with the field and an "i" that shows the long explanation as a bubble; the contacts card has its title, count (and how many are open right now), search and "All / None" in one line and lists the contacts in several columns on a wide screen.
- **The settings use the full screen width, too** (the panel now uses the whole width everywhere). Single selection and number fields keep a sensible width.

## [0.39.0] - 2026-12-01

### Changed

- **Simpler setup.** The setup (and "Configure" of the integration) has one field: the thermostats, and one is enough to start. The profile temperatures are no longer asked there (comfort 21, eco 18, away 16 are the defaults; they are changed in the panel together with everything else: more devices, heating plans, windows and doors, shutters, heating analysis). The form points to the panel. A form without a thermostat shows an error instead of creating an empty setup. Nothing is preselected any more (before, all climate devices were). Existing settings, also profile temperatures, are kept.

## [0.38.4] - 2026-12-01

### Fixed

- **The logo in the README (and so in HACS) is readable in a dark Home Assistant.** The name was dark grey on a transparent background and almost vanished on a dark page; the browser cannot tell the Home Assistant theme, so the light/dark switch did not help. The README now uses one logo (`docs/logo.svg`) whose lettering is a mid grey that reads on light and dark backgrounds.

## [0.38.3] - 2026-12-01

### Added

- **Heating plans: workdays and free days.** Like the shutter plans, a time window of a heating plan can now be for "Workdays" or "Free days" (following the Workday sensor from the settings; without one, Monday to Friday count) instead of single weekdays. Existing plans are unchanged.

- **Outdoor temperature in the header**, left of the temperature curve and the house average. It comes from the outdoor sensor of the heating or, without one, from the outdoor sensor of the shutter settings (a weather entity works, too). A small blue curve of the last 24 hours shows how it developed (the history now records the outdoor temperature as well; the curve builds up from the update on). Both curves in the header are coloured by temperature: blue cold, green comfortable, red hot (indoors from about 19.5 to 23 °C is green, outdoors from 15 to 24 °C).

### Fixed (search)

- **The search box and the floor / room filters now apply to the shutters, too.** Before, only the thermostats were filtered and the shutter cards stayed on the page whatever was typed. A search that finds only shutters no longer shows the "no devices match" message. The status filters (heating, window open ...) concern thermostats and hide the shutters.

### Changed (plan pill)

- **The "Heat" pill on a thermostat card shows the active heating plan** (its name; several active plans joined by "+") while the device is in heating mode and a plan is active. Outside the plan's windows, or without a plan, it says "No heating plan". The pill still switches to heating mode when clicked (its tooltip says "Heat").

### Changed (width)

- **The panel uses the full screen width.** The overview and the heating page are no longer limited to a centred column (1400 / 1120 px); on a wide screen more cards sit side by side and the content lines up with the header. The settings keep their reading width.

### Changed (hot water)

- **The hot water parts of the heating page only show when hot water sensors are set up** (storage temperature, target, special function, circulation or "hot water active"), or when gas was already booked to hot water: the "Hot water" tab, the "Hot water share" card and the hot water entry in the legend of the gas chart.

### Fixed (explanations)

- **A click on the "i" no longer unfolds the card.** The explanation is only shown as a bubble (hover, keyboard focus, or a tap on a phone, which a tap elsewhere closes again); the card keeps its size.

### Removed (title click)

- **A click on the name of a thermostat or shutter card no longer opens the Home Assistant dialog.** (The rows of the expanded device data still open the dialog of their entity.)

### Removed

- **The "Vacation" and "Summer" buttons** in the toolbar of the overview. Summer and vacation mode are still switched by their entities (Settings) and by the services `climate_assistant.set_summer_mode` / `set_vacation`; the mode pill in the header keeps showing the current mode.

### Changed

- **The plus / minus buttons on the cards always move in half degrees** (1 degree in °F), also for thermostats that report a finer step.

### Fixed (buttons)

- **Plus / minus count on every click.** A click shortly after the previous value had been sent started again from the old target (the new one had not arrived yet), so it looked as if the click did nothing. The card now goes on from what it shows until the new target arrives.

### Fixed

- **Shutters:** the daily close (and sunset) waits while a door contact of the shutter does not answer, instead of treating it as closed; a shutter must not close in front of an open terrace door.
- **Away mode:** a thermostat that is unreachable when away mode starts gets the away temperature, too, once it is back.
- **End of vacation / away:** devices with a schedule go straight to their plan, without a brief jump to the old wish first.
- **External temperature sensor:** a sensor that has been silent for three hours is no longer used (the thermostat's own value counts); before, its last value shifted the setpoint for ever.
- **Writes to the storage:** log lines and the temperature history are collected and written every half minute instead of at every change (easier on SD cards); important changes are still saved at once and everything is written when the integration stops.
- **Heating sensors** are removed again when the heating is taken out of the settings (no dead "unknown" entities).
- **Burner run at a restart:** a run that was going on is kept and counted when it ends.
- **Panel:** the heating page and its data are for administrators only; labels for the remove buttons and the expand button, the temperature you set with the plus / minus buttons stays shown when the page refreshes meanwhile, and it is sent without rounding errors.

## [0.38.2] - 2026-12-01

### Fixed

- **Away mode** now starts even when a presence entity keeps updating its attributes (GPS position, accuracy): only a real change of state restarts the delay.
- **Saving on reload.** A change made in the last second before a reload or restart (vacation, away, shutter state) is written when the integration stops.
- **One failing step no longer stops the minute.** Schedules, shutters (each one on its own), problem monitor, heating analysis, learning and history run independently; a broken log listener cannot break the controller.
- **Thermostats with 0.1 steps:** a manual change by one step is recognised (rounding).
- **Shutter ventilation:** no error when the shutter was moved by hand during ventilation.
- **Vacation entity** chosen in the settings is followed at once, not only after its next change.
- **Unloading** the integration first unloads the platforms; if that fails, services, panel and controller stay as they were. No error about an unknown listener on reload.
- **Gas power** is 0 when no pulse came for ten minutes (it stayed at its last value after the burner stopped).
- **Meter mode:** gas is booked to what the boiler did when the meter moved, not to the state at sampling time (a heating run was counted as hot water when the circuit was already in standby). A single unavailable reading no longer loses consumption.
- **Energy dashboard:** the integration's own total sensors are never used as its gas source (reading itself back froze the analysis).
- **Pulses are saved at once** (a crash lost up to six minutes of the totals).
- **Applying recommendations:** a suggestion outside the allowed limits is no longer offered with an "Apply" button that always failed (with a hint instead); "Reset" keeps the 24-hour pause and does not overwrite a value you changed by hand afterwards; limits of 0 and a lower limit above the upper one are handled.
- **Hot water sensor** only turns on while the burner runs for hot water (or the "hot water active" entity says so), not because of a state text such as "hot water standby".
- **No second message after a restart** for a low battery or cold radiator that was already reported.
- **Panel:** it comes back to life when HA puts it back after leaving it (subscriptions and timers); no sideways scrolling on phones (device data, heating analysis, explanation bubbles); a backup import is checked and cannot break the settings or run script; the heating page falls back to the overview when the chosen tab has no data, no longer jumps back after "Apply" when you have left, and ignores a late answer for another range; unknown shutter modes show no "undefined"; labels for the plus/minus buttons and menu; explanations show once (bubble on hover, in the card on touch screens).

## [0.38.1] - 2026-12-01

### Changed

- **Explanations in the panel's design.** The explanations on the heating figures (the "i") no longer use the browser's plain tooltip but a bubble in the style of the panel; it opens on hover or keyboard focus and stays inside the card. On touch screens a tap shows or hides the bubble.

### Fixed

- **"Only 3 of 0 rooms".** The room diagnosis counted only rooms with at least 10 hours of heating data, so it could name three affected rooms out of "0". It now counts every room that has heating data (never fewer than the ones it names).

## [0.38.0] - 2026-12-01

### Changed

- **Heating page redesigned.** A status strip at the top shows what the boiler does right now (coloured dot: heating / hot water), outdoor and flow temperature, power, the most open valve and the boiler settings (curve, cut-off, minimum flow). Below, tabs split the page: *Overview* (key figures, recommendations, effects, gas per day), *Rooms & analysis* (rooms, valve and flow charts, observations), *Hot water* and *Diagnostics*. Recommendations are highlighted; on a phone everything stacks.

### Added

- **Heating sensors in Home Assistant.** As soon as a heating is set up, Climate Assistant provides: *Gas consumption*, *Gas consumption heating* and *Gas consumption hot water* (kWh, `total_increasing`, they never fall back to zero and can be used as a gas source in the Energy dashboard), *Gas power* (kW), *Gas today* (kWh), *Gas per degree day* (kWh/Gt, 7 days), *Hot water share* (%), *Burner runs today*, and the binary sensors *Burner running* and *Hot water heating*. The sums are counted from when this version is installed on; earlier data is not added to them.

## [0.37.5] - 2026-12-01

### Added

- **Explanations on the heating page.** Every figure card (gas today, gas per degree day, hot water share, burner runs, burning with shut valves) has a small "i": hover shows how the value is calculated, a tap opens the explanation in the card (a phone has no hover). The "degree days" explanation (20 °C minus the mean outdoor temperature, only below 15 °C) is also on the legend of the daily gas chart.

## [0.37.4] - 2026-12-01

### Changed

- **The state of a heating circuit works as a boiler state, too.** When the chosen state is the one of a heating circuit (HEATING / STANDBY) instead of the boiler's overall state, gas that is burnt while the circuit is in STANDBY is counted as hot water (a boiler that burns while the heating circuit rests heats hot water). Without burning, STANDBY stays "other". The overall state ("Energy Manager State": HEATING / DHW) is still the better choice.

## [0.37.3] - 2026-12-01

### Fixed

- **The diagnostics and the current values of the heating page follow live.** They were loaded once when the page was opened and then stood still (the pulse counter did not count up, the sensors did not switch on/off). While the page is open they are refreshed every few seconds (only these parts, the rest of the page stays untouched), the whole page once a minute; leaving the page stops it. The power shown under "Now" comes from the pulses when a pulse sensor is used.

## [0.37.2] - 2026-12-01

### Fixed

- **Pulses and room measurements stopped on a day that was started by an older version.** The day row written before an update lacked fields that newer versions use (`gas_events`, `rooms`, ...); every pulse and every sample then ended in an error until the next midnight, so pulses stood at 0 and no burner runs were counted. Day rows are completed when they are loaded and whenever they are used. A failure of the heating analysis or of the problem monitor can no longer stop the rest of the minute (schedules, shutters).
- **The energy per pulse is entered as cubic metres per pulse and energy per cubic metre** (default 0.01 m³ and 10.3 kWh/m³, so 0.103 kWh), and the result is shown next to the fields. Before, a single "kWh per pulse" field was easy to fill with 0.01 (the m³), which made every figure ten times too small.

## [0.37.1] - 2026-12-01

### Changed

- **The chosen heating integration is remembered and its entities come first.** Settings → Heating keeps the integration you chose (it was only remembered until the page was left) and shows it. The lists below then offer only entities of that integration; "From the whole house..." at the end widens a list (the gas meter and its pulse sensor start in the whole house, as they rarely belong to the boiler's integration), "Show all..." opens everything.
- **The sensor lists in Settings → Heating are short and sorted by relevance.** Every list used to offer all sensors of the house alphabetically (finance, door batteries ...). Now each role shows only entities that can be meant (outdoor and flow temperature: temperature sensors; boiler state: text sensors; gas meter: energy/gas sensors; pulse sensor: binary sensors; heating curve, cut-off, minimum flow: number entities; hot water entities by their kind), the likeliest first under "Likely" (by name, for example the boiler's "Energy Manager State" before a circuit state), and "Show all..." at the end opens the complete list for that field when needed.

## [0.37.0] - 2026-12-01

### Added

- **Gas pulse sensor.** Settings → Heating → "Gas pulse sensor" (a binary sensor that switches on/off on every pulse of the gas meter) plus the energy per pulse (default 0.103 kWh for 0.01 m³). Climate Assistant counts the pulses itself into its own kWh meter, which never falls back to zero and recognises burner runs exactly; it takes precedence over a kWh meter entity.
- **Hot water active.** An optional entity that is on while hot water is being heated. It takes precedence over the words of the boiler state when gas is attributed to heating and hot water.
- **Hot water runs shorter than a sample are counted correctly.** With the pulse sensor every pulse is attributed to what the boiler does at that moment (heating / hot water), not by the state at the next sample, so a hot water run of four minutes is no longer counted as heating. The integration recognises the boiler's overall state ("Energy Manager State": HEATING / DHW) and prefers it to the state of a single heating circuit.
- **Diagnostics card** on the heating page: what the boiler is doing now, the gas meter (pulses today, time between pulses, derived power, last change), the gas of today by kind and every chosen sensor with its value and age.

## [0.36.0] - 2026-12-01

### Added

- **Rooms: does the heat arrive?** The heating page lists every room with the hours its valve was fully open and the hours it stayed more than 1 degree below target meanwhile (with the average shortfall and the outdoor and flow temperature then). From the last 7 days it tells a problem of the whole house (almost all rooms; "raise the heating curve") from one of single rooms (a radiator to check: air, valve, hydraulic balancing, size). With only single rooms affected the curve of the whole house is no longer recommended to be raised, and a tip names the rooms instead.
- **Apply a recommendation by button (off by default).** Settings → Heating → "Apply recommendations" allows an "Apply" button on the heating curve and cut-off recommendations. It writes exactly the suggested value to the boiler's number entity after a confirmation, only if the recommendation is still current, inside your limits (and those of the entity), in a small step and not changed within the last 24 hours. The values from before the first change are remembered and "Back to my values" restores them. Every change is logged. Nothing is ever written without your click. There is no recommendation for the minimum flow temperature yet.

## [0.35.0] - 2026-12-01

### Added

- **Recommendations to try (heating page).** A concrete value with the reasons and the data situation: lower the heating curve (valves far from open in heating weather, no room short of heat), raise it (a room clearly below target with a wide open valve: comfort first), lower the outdoor cut-off (heating on mild days), tips on cycling, burning with shut valves and the circulation pump. Nothing is suggested with fewer than 7 heating days. Climate Assistant still changes nothing on the boiler.
- **Changes and effect.** A change of the heating curve or the cut-off is noticed, and the page shows gas per heating degree day in the week before and in the following two weeks, with a warning if the weather differed a lot.
- **Hot water.** Optional entities (storage temperature, target temperature, circulation pump, special function; recognised from the chosen integration): storage temperature, circulation hours per day, recharges per day and the special functions (boost, legionella protection) of the last 7 days, plus observations for a long-running circulation pump.

## [0.34.1] - 2026-12-01

### Fixed

- **Buttons and filters of the main page did not react in a busy Home Assistant.** The panel rebuilt the button bar and all cards on every state change of the whole house (Home Assistant hands over a new `hass` object each time). With many sensors that change constantly (energy meter, boiler, cloud) the button under the mouse was swapped between pressing and releasing, so the click was lost. The panel now renders at most every 350 ms and leaves the elements alone when their content did not change. Reproduced with a simulated update every 40 ms: 0 of 10 clicks arrived before, 10 of 10 now.

## [0.34.0] - 2026-12-01

### Added

- **The gas meter can come from the Energy dashboard.** Settings → Heating → Gas meter offers "From the Energy dashboard" (the first gas source set up there) next to picking your own sensor.

### Fixed

- **A gas counter that falls back to zero** (for example an ESPHome pulse counter after an update or a reboot of the device) no longer loses the consumption between the reset and the next reading: what the counter shows after the reset counts as consumption since then, and its pulses still make burner runs.

## [0.33.0] - 2026-12-01

### Added

- **Choose the heating integration.** Settings → Heating lists the integrations that provide entities looking like a heating system (for example myVAILLANT, recognised by names like flow temperature, outdoor temperature, heating curve, cut-off, minimum flow temperature, circuit state; circuit 0 is preferred, return temperature and cooling state are ignored). Choosing one fills in the entities below; each can still be changed and nothing is stored until you save. The gas meter is picked separately.

## [0.32.0] - 2026-12-01

### Added

- **Central heating analysis (read only).** Settings → Heating: pick the sensors of the boiler (outdoor temperature, flow temperature, boiler state, gas meter in kWh; heating curve, outdoor cut-off and minimum flow temperature as read-only values). A "Heating" page (button next to the mode buttons) shows gas per day (heating / hot water) and **gas per heating degree day**, burner runs and their length from the gas meter pulses, the share of the heating time the boiler burns while every valve is shut, and the **most open valve and the flow temperature against the outdoor temperature**, with plain-word observations (for example a flow temperature that the rooms do not seem to need in mild weather, heating in warm weather, a lot of cycling). Nothing is controlled. The data is kept for 400 days in its own file.

## [0.31.0] - 2026-11-30

### Added

- **History per thermostat.** The expanded card shows the last 24 hours of room temperature, target and valve opening (a day of samples every 5 minutes is stored per device).
- **Window alert.** Settings → Windows → "Window alert after (min)": a window that keeps the heating paused for that long is reported like the other problems (box, log, sensor, notification). Empty = off.
- **Passive learning of heat-up times.** When a heating plan starts and the room is at least 1 degree below the target, the time until the room is within 0.3 degrees of it is recorded (runs disturbed by an open window, a manual change or a mode change are dropped; up to 40 observations per device). Settings → Devices → Preheat shows the suggestion (median of the last 15, from three on, rounded to 5 minutes) with an "Apply" button. Nothing is changed automatically.
- **Copy settings.** A thermostat can take over the window and door times, preheating and the room contacts option of another one, a shutter the angles, elevation, positions, ventilation and sunset settings; nothing is stored until you save.
- **Backup.** Settings → General → Backup exports all settings as a JSON file; an import fills the settings unsaved and is applied with Save.

## [0.30.0] - 2026-11-30

### Added

- **Needs attention.** The panel shows a box above the devices, and a new binary sensor "Needs attention" (the problems are listed in its attributes) is on while something is wrong: a thermostat unreachable or taking no commands for 10 minutes, a low battery, or a **radiator that stays cold** (valve fully open for 45 minutes, room not getting warmer although it is at least 1 degree below the wish). Every problem is written to the log and fired as an event (`climate_assistant_event`, kind `problem`). Optionally (Settings → General → "Notification for problems") it is sent to a Home Assistant notification or a `notify` service such as your phone, once when it appears.
- **Presence / away mode.** Settings → General → "Presence": persons or device trackers. When none of them is home for the set time (default 10 minutes), all thermostats hold the temperature of the "Away" profile (never raising a lower target) and the heating schedules pause; the header says "Away". When somebody comes home, the plan applies again at once. Vacation and summer mode take precedence.

## [0.29.1] - 2026-11-30

### Changed

- **Heating and shutter schedule editor:** each floor is its own row. The floor button on the left is clearly different from the device buttons (dashed outline, floor name in capitals with a count such as "1/2") and shows whether none, some (amber) or all (orange) of the floor's devices are in the plan; the devices follow beside it. The time fields start at the left under the weekdays instead of being pushed to the right, and on phones start, end and the remove button fit into one row.
- **The shutter card says when a shutter has no schedule.** A shutter that is in no schedule and has no default times does not open or close by the clock; before, its card then showed no times at all. It now reads "no shutter schedule" (amber, with an explanation as tooltip), also next to the sunset position if there is one.

## [0.29.0] - 2026-11-30

### Added

- **Open and tilted windows are told apart.** The header shows "1 open" and "1 tilted" side by side with two different window symbols (swung open / tilted; tilted in amber), and the tooltip names the windows of each kind. The room chip in the device list does the same ("1 open · 1 tilted").

### Changed

- **The sunset action is set per shutter only.** The tick "Move at sunset" and the position are in the shutter's own settings (the position field appears when the tick is set). There is no shared sunset position any more, neither in the general shutter settings nor in the shutter schedules. Existing setups keep working: when you open the settings, each shutter takes over the sunset position that its schedule or the general settings had, and it stays in place until you save.

### Removed

- **The "Filter the list" field above long selection lists is gone** (settings: contacts, sensors, ...). The lists themselves stay filtered by kind of entity.

### Fixed

- **Header on phones:** with the new counters the header was wider than a 390 px screen. On phones the logo text and the workday pill are left out (the shutter section still says "Today: workday"), buttons are slightly smaller, and the header fits down to 360 px.

## [0.28.0] - 2026-11-30

### Added

- **Tolerance time for doors.** A door (contact with the device class door or garage door) has to be open for its own time before the thermostats react, e.g. 60 s, while windows keep their shorter time. Set it generally (Settings → Windows → "Door: tolerance time") and, if needed, per thermostat ("Door open (s)"). Empty = like a window (no change for existing setups). If a window is open as well, the window time applies.

### Fixed

- **Layout on phone and tablet.** The schedule settings were wider than the screen on phones (the page scrolled sideways), and the time fields of a time window overflowed on very narrow phones (340 px); both fit now. Shutter cards use the full width on phones like the thermostat cards.
- **Touch devices:** buttons and tabs get bigger touch targets on tablets and phones (chips, shutter buttons, settings tabs, plus/minus), the save bar respects the safe area at the bottom of the screen, and the header is more compact on very narrow phones.

### Changed

- **Shutter card names are shorter:** a leading "Rollo", "Rollladen" or "Jalousie" is left out ("Rollo Kinderzimmer" becomes "Kinderzimmer"), and a name that is exactly doubled ("Rollo Esszimmer Rollo Esszimmer") is shown once. The state text next to the percentage has a little more space.

## [0.27.1] - 2026-11-30

### Fixed

- **Changing a time in a shutter schedule could reopen a closed shutter.** The automation only remembered the kind of the last daily event (open or close). If the closing time was moved later after the shutter had already closed (for example from 22:07 to 22:30), the morning opening became "the last event of the day" again and the shutter was opened at once. Every event (day, kind, time) is now remembered on its own: events that already happened today are not repeated, and the new closing time still closes at its time. Existing shutters are not moved when updating.

### Changed

- **Daily times are easier to trace:** the log entry of a daily opening or closing names the time that fired it ("Daily time (workday, 22:07): shutter closes to 0 %"), and the shutter card lists every opening and closing time of today ("↓ 22:07 / 22:30") when two schedules or entries act on the same shutter, not only the last one.
- **Sun protection hint:** the shutter settings explain in a short text how the shading works (sun position, orientation, minimum elevation, outdoor temperature, brightness, delay, once a day, moving back, manual pause).
- **Shutter cards redesigned:** a small window graphic shows how far the slats are down (amber while shading, blue while ventilating); position, state and the mode badge (shading, ventilation, manual) sit beside it, the daily times below; up, stop and down are round icon buttons (stop only if the shutter supports it). A closed shutter reads "0 % closed", and the room is no longer repeated under the name when the name already contains it.

### Added

- **A shutter can be left out of the sunset action** (Settings → Shutters → "Move at sunset", on by default). Only the shutters you select move to the sunset position; the others only follow the closing time.
- **A shutter can be set to "no window contact of its own"** (Settings → Shutters → "This shutter has no window contact of its own"). Until now a shutter without a selected contact used all contacts of its room, so in a row of three windows with two shutters, the shutter of the window without a contact reacted to the contact of the neighbouring window. With the new option it ignores the room's contacts: no ventilation position, and it is not held back by an open window next to it.

## [0.27.0] - 2026-11-30

### Added

- **Settings overview.** New tab "Overview" in the settings (read-only) lists what can be set generally and what per thermostat, shutter, window and schedule, with the default values. The same table is in the README (English and German).

## [0.26.1] - 2026-11-30

### Added

- **Shutters are logged completely.** Every position a controlled shutter comes to rest at is written to the log ("Shutter is now at 40 % (was 100 %)", category Shutter), whoever moved it: the automation, a wall switch or the app. Shutters are also in the log's device filter now.

### Fixed

- The log text of the slow retries said "every 15 minutes" although they run every 5 minutes since 0.25.1.

- **Reloading the integration left the old listener running**, so two managers reacted to every state change and sent commands. Stopping now removes it.
- **A device taken out of the settings kept its window and retry timers**, and one that waited at its window temperature stayed there. The timers are cancelled and the device gets its wish back once.
- **Summer mode did not switch off a thermostat that someone turned on afterwards** (at the device or by service). It does now.
- **The panel offered "Off" for radiator thermostats although "never leave them off" undoes it at once.** The button (and the bulk entry, if no device could be switched off) is hidden for pure heaters while the option is on and summer mode is off.
- **A shutter without position support (open/close only) was taken for manually moved** after a shading position between 1 and 99 % that could not be sent, which paused the automation. Such a command is no longer remembered.
- **The panel and the services could store a mode the device does not offer** (e.g. "heat" for an air conditioner without heating), so the panel showed it as selected. Such a mode is now ignored.
- **A panel closed while it was still starting** no longer leaves a subscription behind.
- The hint of "Never leave radiator thermostats switched off" now says that pausing for an open window without a window temperature still switches off.

## [0.26.0] - 2026-11-30

### Added

- **Outside summer mode a radiator thermostat is no longer left switched off.** Until now "off" (service `climate_assistant.set_hvac_mode`, the panel, or the thermostat itself) was kept as a lasting wish, so one stray call switched off the whole house and nothing heated again (seen 2026-11-30: all eight thermostats off for an hour). Now a pure heater (it offers `heat`, no `cool`/`heat_cool`) that is set to "off" while summer mode is off goes back to `heat` at once, also when "off" is still stored at startup or after a config change. The log shows "Off ignored outside summer mode: the thermostat is switched back to heat" (kind `heat_kept`, category plan). Air conditioners are excluded. New option `keep_heating` (default on; panel: Settings → General → "Never leave radiator thermostats switched off (except in summer mode)"; WebSocket `set_config`/`get_config`). Summer mode itself still switches everything off and back on as before.

### Fixed

- The tests no longer fail to start with Home Assistant 2026.11 (the fixture now sets up the device registry and config entries first).

## [0.25.1] - 2026-11-30

### Changed

- With an external temperature sensor the log now shows the wish next to the shifted setpoint, e.g. "Sent set_temperature 18 (wish 22, shifted by the external sensor)", so the value sent to the thermostat is no longer mistaken for the target.

- Failed commands are retried more often: after 15, 30, 60, 120 and 300 seconds, then every 5 minutes (was 30 s up to every 15 minutes), so a thermostat that was briefly out of radio reach gets its setpoint sooner. The log still only shows about one entry per hour once the retries are slow.

## [0.25.0] - 2026-11-30

### Added

- The header shows the number of open windows (tilted ones included) and of open shutters, to the left of the workday/free-day pill. A tooltip lists them by name; on narrow screens only icon and number are shown.

### Fixed

- On narrow screens the header buttons no longer overlap the logo.

## [0.24.3] - 2026-11-30

### Changed
- **A thermostat that does not answer is not given up on.** After the four quick retries (30 s, 2, 5 and 15 minutes)
  the integration keeps trying every 15 minutes until the thermostat takes the command, so a radio problem that lasts
  for hours does not leave the room cold. During that time only about one log entry per hour is written ("still not
  reachable").
- The card of such a device shows "⚠ no answer" at the top right.
- The log entry of a failed command names the kind of error if the device gave no message (it was empty before).

## [0.24.2] - 2026-11-30

### Fixed
- **The desired temperature could drop to a wrong value by itself.** The panel took every update of a thermostat that
  did not match the last command as a manual change and adopted its setpoint as the new wish. If a thermostat had not
  taken a command (radio out of reach), a mere new temperature reading made the integration adopt the old setpoint
  the thermostat still showed, e.g. the window temperature, and the room stayed cold even though the plan said 22 °.
  Now only a real change of the thermostat's mode or setpoint counts as a manual change; while a failed command waits
  for its retry nothing is adopted either. If a room already shows a wrong "target", saving the settings once (or
  choosing a profile) applies the plan again.

## [0.24.1] - 2026-11-30

### Fixed
- **A thermostat that did not take a command stayed wrong.** If a command to a thermostat failed (for example "Device
  communication error" with a radio thermostat out of reach), it was only logged: after a plan change, or when the
  heating resumed after a window was closed, the thermostat could stay on its old, low setpoint for hours. Failed
  commands are now repeated: after 30 s, 2 min, 5 min and 15 min, each time sending only what the thermostat does not
  have yet; the log says so ("trying again in 30 s") and, after the last attempt, that it gave up.

## [0.24.0] - 2026-11-29

### Added
- **Diagram for the shading angles** in the shutter settings: a top view (compass with the window direction and the
  range from which the sun shades it; the compass values of the two edges of the range are written next to it) and a side view (minimum sun height) that follow the values while you type.

### Fixed
- The CI syntax check of the panel now checks the file as an ES module, like the browser loads it. As a plain `.js` file
  it let a duplicate variable name pass that stopped the whole panel from loading.

### Removed
- The room temperature condition for shading ("Only from room temperature") is gone: the shading is regulated by the
  outdoor temperature only (general settings). Values saved earlier are ignored.
- The setting "Percentages" (percent closed instead of percent open) is gone: positions always use Home Assistant's
  scale, 0 % = closed and 100 % = fully open. Values stay as they were stored.

### Changed
- Azimuth to the left and to the right of the window direction can be set separately (e.g. when a tree shades the sun
  on one side); the diagram shows both edges, marked L and R (looking out of the window: left = counterclockwise,
  towards smaller compass values). A single value saved earlier counts for both sides until it is changed.
- The pick list for compass points next to the window direction is gone: the field already understands degrees and
  compass points ("225° SW", "Südwest"), and the diagram shows the direction.
- Input fields in a row of the settings line up even when one label wraps to two lines, and the redundant "°" behind
  the direction, range and minimum height fields is gone. Instead the fields show their unit in the value: the
  direction as "225° SW", the sun range as "45°" and the minimum sun height as "10°" (input with or without the sign
  and with comma or point is understood; out-of-range values are limited). The same goes for the other fields of the
  shading block and for all positions: "40 % auf" (or "% zu"), "23.5 °C".
- Clearer names with the technical terms: "Azimuth ± from the window direction" and "Elevation at least", with a
  short explanation below the diagram (azimuth = compass direction, elevation = height above the horizon).
  The two long hints are one short hint now, and the elevation value in the side view sits next to the tip of the ray
  instead of on the dashed line.

## [0.23.0] - 2026-11-29

### Added
- A **binary sensor for every schedule** (heating and shutters): on while the schedule is inside one of its time
  windows, off otherwise and while the schedule is disabled. Like the schedule helpers of Home Assistant it has the
  attribute `next_event` (when the state changes next, looking up to a week ahead), plus `kind`, `enabled`, `devices`,
  `entities` and `windows`. Shutter schedules respect workdays and free days (Workday sensor). New schedules get their
  sensor automatically, a renamed schedule renames it, and a deleted schedule removes it.
- **Outdoor temperature for the sun protection:** in the general settings (shutters, "Shading and manual use") you
  can choose an outdoor temperature sensor or a weather entity and a minimum temperature (default 18 °). A shutter is
  only shaded when it is at least that warm outside, so the winter sun is not shaded away even if the room is already
  warm. Like the brightness and the room temperature it only decides whether shading starts: a shaded shutter stays
  shaded when it gets colder, and an unknown outdoor temperature is ignored.
- **Workday / free day in the header:** next to the mode the header shows whether today is a **workday** or a **free
  day** (from the Workday sensor, else Monday to Friday; the tooltip names the source). On a phone only the icon is
  shown.
- **Filter field for long selection lists** in the settings (sensors, contacts, entities): lists with many entries get
  a field above them; type words to narrow the list down (name or entity id), the chosen entry stays. The outdoor
  temperature list only offers weather entities and temperature sensors that do not belong to one of your thermostats
  or shutters.

## [0.21.0] - 2026-11-29

### Added
- Two sensors: **Open shutters** and **Closed shutters**, the number of the shutters chosen on the Shutters page that
  are closed (position 0) or open (any position above 0, so partly open counts as open). Shutters without a known
  position (unavailable) are not counted. The attributes list the shutters with their areas.

### Changed
- The "All devices…" menu in the overview (apply a profile or a mode to all or all filtered devices) is a menu in the
  panel's own dark design instead of the browser's drop-down list: grouped into Profile and Mode with the temperature
  of each profile, closes after a choice, with Escape or with a click outside.
- The drop-down lists of all other selection fields (filters, presets, settings) now open in the dark design as well
  (they used to be light with white group headings).

### Fixed
- Workdays / free days in a shutter schedule were not kept: the setting got lost when the settings were opened again
  and the next save overwrote it. They are saved and shown correctly now.
- Saving the settings no longer jumps back to the overview: you stay on the settings page, see "Saved" for a moment,
  and the page continues from what was saved.

## [0.19.2] - 2026-11-29

### Changed
- The settings that apply to all shutters (percentage scale, default times and positions, brightness sensor, shading
  and manual-use delays) moved from the shutter page to the **General** settings (card "Shutters"); the shutter page
  only shows the list and the settings of the selected shutter.

## [0.19.1] - 2026-11-29

### Changed
- Times and schedules are no longer set per shutter: the shutter settings only keep the switch "use the daily times
  for this shutter" (opening and closing times come from the schedules, shutters without a schedule use the default
  times). The per-shutter open/close times and sunset position are gone; schedules have their own sunset position, the
  default sunset position is in the block "Default times". Values saved earlier per shutter are no longer used.

## [0.19.0] - 2026-11-29

### Added
- Two sensors: **Open windows** and **Tilted windows**, the number of windows in that state. Every window device is
  counted once: tilted if its tilt angle is above the threshold (even if its contact reports closed), otherwise open
  if its contact is open, otherwise closed, so a device never shows up in both counters. Counted are contacts of the
  class window or opening that have an area and are not deselected on the Windows page (doors and garage doors are
  not counted). The attributes list the devices (name and area, plus the contact entities).

### Fixed
- The Windows page no longer lists contacts that have no area (neither of their own nor of their device): the
  automatic detection does not find them either. Contacts assigned by hand to a device or shutter are still shown.

## [0.18.0] - 2026-11-29

### Added
- Contacts found automatically can be **deselected** on the Windows page: every contact has a checkbox ("use
  automatically for the room"), e.g. to take the front door or the garage door out of the heating logic. Ignored
  contacts are dimmed and no longer count for the devices and shutters of their room; contacts assigned by hand to a
  device or shutter keep working. There is a filter field and "All" / "None" for the visible contacts.

### Changed
- **Stricter contact detection:** the device class decides first. A contact is a binary sensor of the class window,
  door, opening or garage door; a **tilt angle** (an entity in degrees, or named like a tilt sensor) only counts as
  part of the device of such a contact and no longer on its own. The room is only looked at for what passed this
  filter (a tilt angle uses the room of its contact). A tilt sensor without such a device is not a window contact any
  more. The Windows page shows one row per contact with the angle of its device merged into the state (e.g. "tilted ·
  10°") and the manufacturer and model; ignoring a contact also ignores its tilt angle. Tilt sensors can still be
  picked by hand in the device and shutter settings, but only those of contact devices are offered.

## [0.17.0] - 2026-11-29

### Added
- New settings page **Windows** (between Devices and Heating plans): all window and door contacts and tilt sensors
  with their current state (closed, open, tilted with the angle), grouped by floor and room, and which heating
  devices and shutters react to each one (following your current, even unsaved, settings). The window options moved
  here from the general settings: use the contacts of a room automatically, and the tilt sensor threshold.
- **Shutter schedules:** the schedules page can now hold schedules for shutters. A shutter is open between "Open" and
  "Close" on the chosen weekdays or on **workdays / free days** (Workday sensor), with its own open, close and sunset
  positions (empty = the values of the shutter settings). Overnight windows (close after midnight) work; a shutter can
  be in several schedules. A shutter without a schedule keeps using the default times of the shutter settings. Shutters
  are assigned in the schedule or in the shutter's own settings. The window rules still apply (a tilted window stops
  closing at the ventilation position and the rest follows once it is shut).

### Changed
- "Heating plans" are now called **Schedules** (the page, the labels and the log category). Existing plans keep working
  unchanged as heating schedules.

## [0.16.0] - 2026-11-29

### Added
- **Window contacts with a tilt angle:** sensors that report an angle (0 = closed, e.g. 10 = tilted) work as window
  contacts for heating (pause), shutters (ventilation position, daily closing) and the log. They are detected in the
  room automatically if they are named like a tilt sensor ("tilt", "Neigung", "Kipp", "Winkel", or "angle" in
  degrees) and can be picked in the device and shutter settings (group "Tilt sensors"). Text states such as
  "tilted"/"open"/"closed" are understood too. A threshold in the general settings (default 0) ignores small values.

## [0.15.0] - 2026-11-29

### Added
- A **<Floor> temperature** sensor for every floor that has areas with managed devices (average of all its devices).
  Floors are taken from the area settings of Home Assistant: moving an area to another floor or renaming a floor
  updates the sensors, and floors that appear later get their sensor automatically. Areas without a floor only have
  their room sensor.
- **Shutters** (`cover` entities) in the integration, in one place together with the heating:
  - **Shading by sun position and window orientation:** per shutter you enter the direction its window faces
    (azimuth), how far the sun may be to either side, the minimum sun elevation and the shading position. While the
    sun shines onto the window the shutter moves to that position and goes back to where it was once the sun has
    moved on. The window direction can be entered the way a phone compass shows it ("225", "225° SW", "Südwest")
    or picked from a list of compass points. It shades **once per day**: clouds or a cooling room do not open it in between, and it does not shade
    again the same day. Optional: a brightness sensor (global) and a minimum room temperature (so free solar heat is not shaded
    away); delays prevent flapping.
  - **Ventilation position:** if a shutter is lower than its ventilation position and its window is opened, it moves to
    that position and returns to where it was after the window is closed again. The shutter's own window contacts can
    be chosen, otherwise all contacts of its room count.
  - Safety: nothing is moved while a window or door of the shutter is open, and moving a shutter by hand pauses its
    automation for a while (60 minutes by default).
  - Settings tab "Shutters" (list by floor and room, per-shutter settings, global settings), a "Shutters" section in
    the overview with position, status (shading, ventilation, manual) and open/close buttons, and log entries.
  - Shutters without position support are closed/opened instead of moved to a position.
  - **Daily opening and closing times:** default times for workdays and for free days, optionally overridden per
    shutter (or switched off for a shutter). The **Workday sensor** (binary sensor of the Workday integration, chosen in
    the general settings) decides which times apply; without one Monday to Friday count as workdays. A time missed while
    Home Assistant was down is caught up. The daily time wins over shading and over a manual pause. If a window is open
    when it is time to close (e.g. tilted), the shutter only closes down to its ventilation position and finishes
    closing once the window is shut; without a ventilation position it waits. The overview shows today's times.
  - **Sunset position:** at sunset a shutter moves to its own position (e.g. 80 % closed at sunset, fully closed at the
    daily closing time), globally or per shutter. It only ever closes further, never opens, is skipped if the closing
    time has passed already, and follows the same window rules as the daily closing.
  - Positions use Home Assistant's scale by default (0 % = closed, 100 % = fully open). If you prefer "percent
    closed", switch the setting "Percentages" in the shutter settings: entering and display change, the stored values
    and the shutters themselves always use Home Assistant's scale.

## [0.13.1] - 2026-11-29

### Fixed
- While a window is open, the target on the card shows what the device actually holds: the window temperature of its
  heating plan (or "Off" if there is none), instead of the desired temperature. The +/- buttons are disabled
  during that time; the tooltip names the temperature the device returns to afterwards.

## [0.13.0] - 2026-11-29

### Added
- Temperature sensors for automations, dashboards and the long-term statistics of Home Assistant: **House temperature**
  (average of all managed devices; attributes `devices` and `heating`) and one **<Area> temperature** sensor for every
  area that contains managed devices. Rooms that appear later get their sensor automatically, a renamed area renames
  its sensor, and a thermostat's external temperature sensor is used if one is assigned. All sensors belong to the
  "Climate Assistant" service device.
- Vacation mode can follow an existing entity (`input_boolean`, `switch`, `binary_sensor` or `schedule`), just like
  summer mode: choose it in the settings. Switches and input booleans can still be toggled from the panel (the entity
  is switched); read-only entities disable the button. Without an entity the button in the panel works as before.
- A small graph next to the average temperature in the overview shows the house temperature of the last 24 hours.
  The integration records the average of all managed devices every 5 minutes (a week is kept, also across restarts);
  hover the graph for the minimum and maximum. New websocket command `climate_assistant/get_history`.

## [0.12.1] - 2026-11-29

### Added
- The current operating mode is always visible in the header bar: **Winter mode** (normal operation, light blue
  snowflake), **Summer mode** (yellow, sun). Vacation mode can be on top of either and is then appended
  ("Winter mode + Vacation mode", violet). The tooltip names the entity that drives summer mode. On a phone only the icon is shown.

### Changed
- The yellow banner under the header is gone because the mode is shown in the header now.
- On narrow screens the title in the header no longer wraps into two lines.

## [0.12.0] - 2026-11-29

### Added
- Logo: a dial that runs from cool (blue) to warm (orange) around a house, in the colours of the panel, with a
  wordmark set in Outfit (converted to outlines, so it looks the same everywhere). The vector files are in `docs/`
  (icon, and the logo for light and dark backgrounds), the README shows it, and the panel header carries the icon.
- Brand images for Home Assistant in `custom_components/climate_assistant/brand/` (`icon.png`, `logo.png`,
  `dark_logo.png` and their `@2x` versions), picked up by Home Assistant versions that read brand images from the
  integration folder.
- A test that checks the brand images (presence, sizes, transparency) and the files the README refers to.

### Changed
- **The temperatures now belong to the heating plan.** Every plan has its own target temperature (inside its time
  windows), setback temperature (outside) and window-open temperature (empty = switch the device off), set in the
  plan editor. A device only picks its plan(s) and shows their temperatures; the "Temperatures of the heating plan"
  card under General and the per-device temperature fields are gone. With several plans on a device the first *active*
  plan sets the target, the first plan sets the setback and the window-open temperature, and a change from one active
  plan to another applies the new plan's target. Vacation mode uses the setback of the device's plan.
- Migration is automatic: plans without temperatures take over the former global values when you open the
  settings (saved with the next Save; until then the global values keep working). Temperature overrides that were set
  on a device are cleared by the next Save. Preheating stays a setting of the device.
- Leaving the settings and the log is easy: a "← Back" button with the page title at the top, the header button
  that opened the page now closes it again (and is highlighted while you are there), a click on the title or the
  Escape key goes back too. With unsaved changes in the settings it asks before discarding them.
- The settings button in the header is now a gear drawn as a vector icon (outline with eight teeth, in the same style
  as the log icon) instead of the gear character from the system font, so it looks the same on every device;
  the Filter button carries a funnel icon.

## [0.11.0] - 2026-11-29

### Changed
- Completely redesigned settings page: more compact and easier to operate.
  - A short navigation on the left (General, Devices, Heating plans; tabs on a phone) and a bar at the bottom with
    Save/Cancel that shows "Unsaved changes" and asks before discarding them.
  - **General** collects everything that applies to all devices on one screen: heating plan temperatures, quick
    profiles, the summer mode entity and the area window contacts.
  - **Devices**: the device list (grouped by floor, with a search and select all/none) sits next to the settings of the
    selected device, which are arranged in four small sections (heating plan, temperatures, window contacts, sensors).
    A device that is not controlled shows a button to add it.
  - **Heating plans**: the list of plans next to an editor with the devices (with a quick-select per floor) and the
    time windows, each window with its days and times on one line.
- An open window is no longer shown twice: when the room header already shows it ("1 open"), the card of a paused
  thermostat just says "paused". Without a room header the card still says "Window open".

## [0.10.0] - 2026-11-29

### Changed
- Much calmer overview page:
  - The bulk actions moved into one "All devices…" menu (profiles, off, heat; it acts on the filtered devices while a
    filter is active) next to the Vacation and Summer buttons, with just one line of average temperature and heating count.
  - The filter bar is a single row (floor chips, search, a Filter button); area and status only appear behind the
    Filter button, and a reset button shows up while a filter is active.
  - Floor headers show just the name and the number of devices; each room shows one window chip ("1 open" /
    "closed") instead of one chip per contact, with the individual contacts in its tooltip.
  - Rooms now flow side by side across the whole panel width instead of standing in one narrow column with empty
    space next to it; the cards have a fixed compact width (one full-width column on a phone), and the mode buttons
    and the status share one row.
  - Device cards show only what you need every day: temperature, target control, mode, status, valve and battery.
    Preset, sensor/plan line and the device data list appear when you expand a card with the small arrow; the
    expanded cards are remembered in the browser.
## [0.9.0] - 2026-11-29

### Added
- Summer mode: pauses all control and keeps every thermostat switched off (or at its minimum temperature if it has no
  off mode). While it is on, heating plans, window handling (including the window-open temperature), the external
  sensor shift and vacation mode do nothing, manual changes on a thermostat are not adopted, and a thermostat that
  comes back after a power loss or reboot is switched off again. When summer mode ends, the previous target and mode of
  every device are restored, window states are checked and the heating plans apply again. The state survives restarts.
- Use an entity you already have: choose it under Settings → Devices → Summer mode. It can be an `input_boolean`,
  `switch`, `binary_sensor` or `schedule`; "on" means summer mode, "off" means control resumes. An unknown or
  unavailable state keeps the last mode. For `input_boolean` and `switch` the panel button and the service switch that
  entity; for read-only entities (binary sensors, schedules) the button is disabled and shows what it follows.
- Without such an entity the **Summer** button in the panel (and the service `climate_assistant.set_summer_mode`) switches
  the mode itself.
- The panel shows a banner while summer mode is on, marks every card with "Summer mode" and dims its controls and the
  bulk actions. The log records when and by which entity summer mode was switched.
- Tests for summer mode with and without an entity (restart, window, heating plan, reconnecting device, manual
  changes, read-only entity).

### Changed
- Much more compact device cards (about a third of the height): the target temperature control now sits next to the
  current temperature, mode buttons and the status share one row, and paddings, fonts and the grid are smaller (cards
  from 270 px width, one column on a phone). The status text for an open window is now just "Window open".
- The word "TRV" is left out of the card title ("TRV Gästezimmer" shows as "Gästezimmer"); the entity names in Home Assistant
  and the lists in the settings are unchanged.

## [0.8.1] - 2026-11-29

### Changed
- Valve position and battery are now shown as an icon with the percentage in the top right corner of the card,
  next to the device name, instead of as two tiles. The battery icon shows the level and turns red at 20 % or below,
  the valve is orange while it is open and grey at 0 %. A battery-low sensor without a level shows OK/low. Long
  device names are shortened so the indicators always fit, also on a phone.
- The "Ist" label now stands right next to the large temperature, above the unit (°C), instead of above the number.
  The card is one line shorter.

## [0.8.0] - 2026-11-29

### Added
- All entities of a thermostat's Home Assistant device are collected from the registries (hidden and disabled ones
  excluded): battery, valve position, signal strength, local temperature, calibration offset, child lock, window
  detection and so on. Each card has a collapsible "Device data" list with their values; a click opens the usual
  more-info dialog. The list stays open while the panel updates.
- Battery and valve position are shown directly on every card (a battery-low sensor without a level shows OK/low
  instead). The battery turns red at 20 % or below and a "battery low" entry is written to the log once per drop (again after it recovered).
- Valve position is now also found automatically among the device's entities (for example `pi_heating_demand` or
  `valve_position` sensors/numbers); settings like "valve closing degree" or "offset" are ignored. An explicit
  sensor and the thermostat's own attributes still take precedence, and the settings show what was detected.
- Tests with real registries (battery, valve detection, device entities, low-battery logging) and a test that
  guards the panel's translation table against duplicate or missing keys.

## [0.7.0] - 2026-11-29

### Added
- Heating plans can be assigned from the device side: every device in the settings (Devices tab) lists all heating
  plans as toggles, so you can choose which plans apply to it without opening each plan. It is the same assignment
  as in the plan editor, so changes show up in both places. With several plans a device counts as active as soon as
  one of them is active; without a plan it is never switched automatically.
- Each card shows the names of the plans that apply to the device.

## [0.6.0] - 2026-11-29

### Added
- Devices are grouped by floor in the panel, using Home Assistant's floors and areas (the device's own
  area, otherwise the area of its device). Floors are sorted by level, devices without a floor come last,
  rooms are sorted within a floor. Each floor header shows the number of devices, the average temperature
  and how many are heating; each card shows its room.
- Filters in the panel: floor chips (multi-select), area, status (heating, window open, paused, plan
  active/inactive, unavailable) and a text search. The floor, area and status filter is remembered in the browser.
- Bulk actions (profiles, all off, all heat) apply to the filtered devices while a filter is active; the label
  shows how many. Vacation mode stays global.
- Window and door contacts per area: the `window`, `door`, `opening` and `garage_door` binary sensors that
  are in the same Home Assistant area as a thermostat (their own area, otherwise the area of their device)
  are used automatically. If any of them opens, **all** thermostats in that area are paused; they resume
  only when every contact in the area is closed again. The same delays, window-open temperature and
  restart check as for explicit contacts apply. It can be switched off globally and per device, contacts
  can still be added per device, and moving a contact into or out of an area takes effect immediately.
- Within a floor the panel groups the devices by area (room) and shows the area's contacts with their state
  (open/closed) in the room header.
- The settings group the device list by floor and show the room; schedules get a quick-select chip per floor;
  the log's device filter is grouped by floor.

## [0.5.0] - 2026-11-29

### Changed
- **Breaking:** the project is now called **Climate Assistant** and the internal name changed with it.
  Everything that was `heat_assistant` / `heat-assistant` is now `climate_assistant` / `climate-assistant`:
  - integration domain and folder `custom_components/climate_assistant`
  - services `climate_assistant.set_temperature`, `set_hvac_mode`, `apply_profile`, `set_vacation`
  - event `climate_assistant_event`
  - WebSocket commands `climate_assistant/...`
  - panel URL `/climate-assistant`, panel element and file names, storage file `climate_assistant.state`
  - repository links in `manifest.json` and the changelog point to `climate-assistant`
- Panel title, integration name, texts, translations and documentation use the new name.

### Added
- Migration from `heat_assistant`: when the integration is set up, entities, profiles, devices, schedules and
  plan temperatures of an existing "Heat Assistant" entry are offered as defaults and carried over, and the
  stored desired state, vacation mode and activity log are imported on first start.

### Migration
1. Update to this version (HACS: download it, then remove the old `custom_components/heat_assistant` folder).
2. Restart Home Assistant. The old "Heat Assistant" entry will show an error because its code is gone.
3. Settings → Devices & services → Add integration → **Climate Assistant**. Confirm the form: your settings are
   already filled in and devices and schedules are carried over.
4. Delete the old "Heat Assistant" entry.
5. Rename `heat_assistant.*` services and the `heat_assistant_event` event in your automations and scripts.

## [0.4.0] - 2026-11-29

### Added
- Heating plan temperatures: a **target temperature** while a heating schedule is active, a
  **setback temperature** while it is inactive, and a **window-open temperature** (empty = switch
  the device off). Defaults are set in the Profiles tab, every device can override them.
- Preheating: per device, heating starts a configurable number of minutes before a schedule window.
- Vacation mode: a button in the panel and the service `heat_assistant.set_vacation` hold every
  device at its setback temperature and pause the schedules; the previous targets are restored when
  it is switched off. The state is persisted across restarts.
- The panel shows whether the plan is active or inactive on each card.
- Activity log: every decision is recorded (startup checks, window opened/closed, pause/resume,
  plan changes, vacation mode, user and manual changes, commands sent to the thermostats, external
  sensor shifts, valve changes, errors). It is shown in a new Log view in the panel with filters for
  device, category (window, valve, plan, changes, commands, system, errors) and free text, written to
  the Home Assistant log (`custom_components.heat_assistant`, details at debug level), fired as
  `heat_assistant_event` on the event bus, and the last 300 entries are kept across restarts.
- Valve position: shown on each card and logged on significant changes. It is detected from common
  climate attributes (`valve_position`, `pi_heating_demand`, `position`, `valve_opening`,
  `heating_demand`) or read from an optional sensor/number entity per device.
- WebSocket command `heat_assistant/subscribe_log`.

### Changed
- **Breaking:** heating schedules are now time windows (days, start, end; an end before the start
  continues past midnight) instead of time slots with a temperature. Schedules created with 0.3.0
  are converted to windows from their old time to 22:00 and should be checked.
- Saving the settings re-applies the current plan state to all devices.
- The WebSocket state subscription now delivers `{devices, vacation}`.

## [0.3.0] - 2026-11-29

### Added
- GitHub Actions: CI (tests, hassfest, HACS validation) on every pull request, and an
  automatic tag and GitHub release on `main` once CI is green and the version is new.
- Heating schedules: weekly time slots per schedule, each setting a temperature, a profile
  (Comfort/Eco/Away) or "off", assigned to any number of devices. A slot stays in effect until the
  next one; manual changes are kept until the next slot.
- Window contacts per device (any number of `binary_sensor`s) with configurable open/close delays.
  An open window switches the device off (or to its minimum temperature if it has no off mode);
  closing it restores the previous target and mode.
- Window state is checked after every Home Assistant restart, and again when a device or contact
  becomes available: a window opened or closed while Home Assistant was down is handled correctly.
  The paused state is persisted across restarts.
- External temperature sensor per device: the thermostat's setpoint is shifted by the difference
  between its own reading and the external sensor, so the room is regulated on the external value.
- The panel shows the window/paused state and the external sensor value, and lets administrators
  configure devices, window contacts, sensors, schedules and profiles (new Devices / Schedules /
  Profiles tabs in the settings).
- Manager keeps the desired target and mode per device in persistent storage; changes made directly
  on a thermostat are adopted as the new desired state.
- WebSocket commands `heat_assistant/subscribe_state` and an extended `heat_assistant/set_config`.
- Behaviour tests (window handling, restart, external sensor, schedules) running against a real
  Home Assistant core.

### Changed
- New panel design inspired by [glow-dashboard](https://github.com/deepblue120/glow-dashboard):
  dark card layout, large current temperature, heating/cooling accent colours.
- The panel uses the Outfit font (SIL Open Font License 1.1), bundled locally in
  `frontend/fonts/` together with its license; no external font requests are made.
- All code, documentation and the changelog are in English; German is provided as a
  translation and is selected automatically according to the Home Assistant language.
- `set_temperature`, `set_hvac_mode` and `apply_profile` now update the desired state, so they also
  work while a window is open (applied when it closes).
- The options flow keeps devices and schedules when entities or profiles are edited.
- CI installs Home Assistant to run the behaviour tests.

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

[Unreleased]: https://github.com/weskona/climate-assistant/compare/v0.12.1...HEAD
[0.12.1]: https://github.com/weskona/climate-assistant/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/weskona/climate-assistant/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/weskona/climate-assistant/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/weskona/climate-assistant/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/weskona/climate-assistant/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/weskona/climate-assistant/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/weskona/climate-assistant/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/weskona/climate-assistant/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/weskona/climate-assistant/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/weskona/climate-assistant/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/weskona/climate-assistant/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/weskona/climate-assistant/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/weskona/climate-assistant/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/weskona/climate-assistant/releases/tag/v0.1.0
