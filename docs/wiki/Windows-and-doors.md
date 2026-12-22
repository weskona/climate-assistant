# Windows and doors

Window and door contacts are picked up per room (Home Assistant area) from their device class (`window`, `door`, `garage_door`, `opening`). If any contact in a room opens, all thermostats in that room switch off (or go to the window-open temperature) and come back when every contact is closed, with configurable delays.

- **Settings → Rooms →** room **→ Windows / Doors / Windows & doors:** the contacts of the room and what they affect (heating, shutters). The tab is called *Doors* if the room has only door contacts.
- **Tilt sensors:** a device that also reports an angle can count as open above a threshold (General → Comfort & windows).
- **Door tolerance time** and **window alert** are set under Settings → General → Comfort & windows.
- A contact can be ignored; contacts are re-checked after every Home Assistant restart.

For the correct label ("Doors" instead of "Windows") the contact needs the device class `door` or `garage_door` in Home Assistant.
