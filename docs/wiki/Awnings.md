# Awnings

Awnings are **covers** (`cover.*`). Climate Assistant finds them by the **device class "Awning"**.

> **Requirement:** the cover must have the device class *Awning* in Home Assistant (Settings → Devices & services → Entities → the cover → Settings → *Show as*). Without it the awning does not appear in Climate Assistant.

Settings: **Settings → Rooms →** the room of the awning **→ Awnings**. Switch on **Control this awning**; nothing is controlled while it is off. A cover with the device class *Awning* is not offered as a shutter.

- **Wind** (safety first): wind sensor (km/h, m/s, mph or knots are recognised), limit (default 40 km/h) and how long it has to be exceeded (1 min). The awning then retracts at once and stays in for a set time (30 min). This applies before everything else, also after a manual move.
- **Rain:** a `binary_sensor` (on = rain) or a numeric sensor with a threshold. The awning retracts and stays in (30 min).
- **Sun:** own direction (default 180°), sun ± 80°, minimum sun elevation 20°, minimum outdoor temperature 18 °C, optionally a brightness sensor and an indoor temperature. It extends after 5 minutes of sun and retracts after 15 minutes without.
- **Manual move:** pauses only the sun automation (default 120 min), not the wind protection.
- Awnings that cannot report a position are opened and closed ("open" = extended).
