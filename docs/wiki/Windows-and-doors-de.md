# Fenster und Türen

Fenster- und Türkontakte werden je Raum (Home-Assistant-Bereich) über ihre Geräteklasse erkannt (`window`, `door`, `garage_door`, `opening`). Öffnet sich ein Kontakt im Raum, schalten alle Thermostate dieses Raums ab (oder gehen auf die Temperatur „Fenster offen“) und kommen zurück, wenn alle Kontakte zu sind, mit einstellbaren Verzögerungen.

- **Einstellungen → Räume →** Raum **→ Fenster / Türen / Fenster & Türen:** die Kontakte des Raums und was sie beeinflussen (Heizung, Rollläden). Der Reiter heißt *Türen*, wenn der Raum nur Türkontakte hat.
- **Neigungssensoren:** Ein Gerät, das auch einen Winkel meldet, kann ab einem Schwellwert als offen zählen (Allgemein → Komfort & Fenster).
- **Türtoleranzzeit** und **Fenster-Warnung** stellst du unter Einstellungen → Allgemein → Komfort & Fenster ein.
- Ein Kontakt kann ignoriert werden; nach jedem Neustart von Home Assistant werden alle Kontakte neu geprüft.

Für die richtige Beschriftung („Türen“ statt „Fenster“) braucht der Kontakt in Home Assistant die Geräteklasse `door` oder `garage_door`.
