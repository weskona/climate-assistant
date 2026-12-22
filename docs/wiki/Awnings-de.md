# Markisen

Markisen sind **Abdeckungen** (`cover.*`). Climate Assistant findet sie über die **Geräteklasse „Markise“**.

> **Voraussetzung:** Die Abdeckung muss in Home Assistant die Geräteklasse *Markise* haben (Einstellungen → Geräte & Dienste → Entitäten → die Abdeckung → Einstellungen → *Anzeigen als*). Ohne sie taucht die Markise in Climate Assistant nicht auf.

Einstellungen: **Einstellungen → Räume →** der Raum der Markise **→ Markisen**. **Markise steuern** einschalten; solange es aus ist, wird nichts gesteuert. Eine Abdeckung mit der Geräteklasse *Markise* wird nicht als Rollladen angeboten.

- **Wind** (Sicherheit zuerst): Windsensor (km/h, m/s, mph oder Knoten werden erkannt), Grenzwert (Vorgabe 40 km/h) und wie lange er überschritten sein muss (1 Min.). Die Markise fährt dann sofort ein und bleibt eine einstellbare Zeit eingefahren (30 Min.). Das gilt vor allem anderen, auch nach einer Handbedienung.
- **Regen:** ein `binary_sensor` (an = Regen) oder ein Zahlensensor mit Schwellwert. Die Markise fährt ein und bleibt eingefahren (30 Min.).
- **Sonne:** eigene Himmelsrichtung (Vorgabe 180°), Sonne ± 80°, Mindesthöhe 20°, Außentemperatur mindestens 18 °C, optional Helligkeit und Innentemperatur. Sie fährt nach 5 Minuten Sonne aus und nach 15 Minuten ohne Sonne ein.
- **Handbedienung:** pausiert nur die Sonnenautomatik (Vorgabe 120 Min.), nicht den Windschutz.
- Markisen ohne Positionsangabe werden geöffnet und geschlossen („offen“ = ausgefahren).
