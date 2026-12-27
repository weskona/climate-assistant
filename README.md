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

# Climate Assistant

Home Assistant integration with its own sidebar panel for central control of radiator
thermostats (TRVs), air conditioners and any other `climate` entity.
The UI follows your Home Assistant language (English and German). [Deutsche Anleitung](README.de.md) · [Wiki](https://github.com/weskona/climate-assistant/wiki)

## Features
- Panel with all devices at a glance: target temperature via +/-, HVAC mode, presets
- Bulk actions in the "All devices…" menu: **Comfort / Eco / Away** profiles, all off, all heat (for the filtered devices if a filter is active)
- **Heating schedules:** weekly time windows; target temperature inside, setback temperature outside,
  optional preheating
  (assign plans in the plan editor or per device; several plans can apply to one device)
- **Vacation mode:** hold every device at its setback temperature
- **Summer mode:** pause everything and switch all thermostats off, driven by an entity you already have
- **Window contacts:** one or more contacts per thermostat, plus the window and door sensors of its Home Assistant
  area: if any window in a room opens, all thermostats in that room switch off and come back when every window is
  closed (with configurable delays)
- **Restart-safe:** window contacts are checked after every Home Assistant restart
- **External temperature sensor:** regulate on a room sensor instead of the thermostat's own thermometer
- **Floors and filters:** devices are grouped by floor (from Home Assistant's floors and areas); filter by
  floor, room, status or text, and apply bulk actions to just the filtered devices
- **Device data:** all entities of a thermostat's device (battery, valve position, signal, calibration, ...) in a
  collapsible list on its card; low batteries are highlighted and logged
- **Valve position:** shown per device (from the thermostat's attributes, the device's entities or an optional sensor)
- **Activity log:** see everything that happens, filterable by device, category and text
- Configurable directly in the panel (gear icon, administrators only)
- Services `climate_assistant.set_temperature`, `set_hvac_mode`, `apply_profile` for automations

## How it works
Climate Assistant keeps the *desired* temperature and mode of every device and tells the thermostat
what that requires:

- **Window open:** after the open delay the device is set to the window-open temperature, or switched off
  if none is configured (or to its minimum temperature if it has no off mode). When all contacts are closed again (after the close delay),
  the desired state is restored. Changes made while paused are kept for later.
- **After a restart:** once Home Assistant has started, every contact is checked. An open window
  pauses the device immediately; a window that was closed while Home Assistant was down resumes it.
  If a contact is still unavailable, nothing is decided until it reports a state.
- **External sensor:** the setpoint sent to the thermostat is
  `target + (thermostat reading - sensor reading)`, rounded to the device's step and limited to its
  min/max. The panel shows the sensor value as the current temperature.
- **Schedules:** a schedule is a set of time windows (days, start, end; an end before the start continues
  past midnight). Inside a window a device gets its *target* temperature, outside it its *setback*
  temperature; with preheating the window starts earlier. The switch is made once per change, so manual
  changes stay until the next change. A device without an enabled schedule is never switched automatically.
  Saving the settings re-applies the current state.
- **Temperatures per heating schedule:** every schedule has its own target, setback and window-open temperature (empty = switch
  the device off); a device just picks its plan(s). With several plans on a device, the first active plan sets the target
  and the first plan the setback and window-open temperature.
- **Vacation mode:** every device holds its setback temperature and schedules are paused until it is switched off.
- **Changes on the thermostat itself** (dial, app) are adopted as the new desired state.

## House temperature graph
The overview shows the average temperature of all devices together with a graph of the last 24 hours. The values are
recorded by the integration itself every 5 minutes, so no recorder history is needed.

## Schedules
The "Schedules" page (formerly "Heating plans") has two kinds: **heating schedules** (time windows with target,
setback and window-open temperature) and **shutter schedules** (a shutter is open between "Open" and "Close", on
selected weekdays or on workdays / free days, with its own open and close positions). A shutter without a
schedule is not moved by the clock (it still shades and ventilates); give it a schedule.

## Shutters
Choose the shutters in the settings (tab "Shutters"). Per shutter you can set:
- **Shading:** the direction the window faces (0 = north, 90 = east, 180 = south, 270 = west; enter what your phone
  compass shows, e.g. "225° SW" or "southwest"; a diagram explains the angles), how far the sun may be
  off to either side, the minimum sun elevation, the shading position. A
  brightness sensor is optional and shared by all shutters. The temperature regulates the shading only by an outdoor temperature (sensor or weather entity): shading does not happen while it is cold outside. Shading happens once per day: clouds do not open the shutter again, it opens when the sun has moved on. The sun position comes from the `sun` integration.
- **Ventilation:** a position the shutter moves to when its window is opened while it is lower; it returns afterwards.

- **Daily times:** come from the shutter schedules (Settings › Schedules). Per shutter you can tick "Move at sunset" and give a position: the shutter then moves there at sunset (never opening it). Positions use Home Assistant's scale
  (0 % = closed, 100 % = open). Choose
  the Workday sensor in the general settings (otherwise Monday to Friday are workdays). If a window is open at closing
  time (e.g. tilted), the shutter only closes down to its ventilation position and finishes once the window is shut.

Nothing is moved while a window or door of the shutter is open, and moving a shutter by hand pauses the automation.

## Window contacts
The settings page "Windows" lists all contacts with their state and shows which devices and shutters react to them.
Contacts found automatically can be switched off there (e.g. the front door).
Contacts are found by device class (binary sensors of the class window, door, opening or garage door) in the rooms
of your devices. If the device of a contact also reports a tilt angle (in degrees, 0 = closed, e.g. 10 = tilted), it
belongs to that contact; a tilt sensor without such a device is not a contact. A tilted window pauses the heating and lets shutters go to their
ventilation position.

## Sensors
The integration creates a **House temperature** sensor (average of all devices) and one temperature sensor per area
that contains managed devices (e.g. "Living room temperature") and per floor (e.g. "Ground floor temperature"). Use them in automations, dashboards and statistics.

Every schedule has a **binary sensor** (on while it is inside a time window, attribute `next_event` like the schedule helpers).
Two sensors count the **open** and **closed shutters** (those chosen in the shutter settings; partly open counts as open).
Two more sensors count the **open** and the **tilted windows** (every window device once; the attributes list the
devices). Doors are not counted.

## Modes
The header always shows the current mode: **winter mode** is the normal operation (schedules, window handling and
temperatures work as configured), **vacation mode** (can be combined with winter or summer mode) holds every device at its setback temperature, optionally driven by an existing entity (settings), and **summer mode**
(below) pauses everything and keeps the thermostats off.

## Needs attention
The panel shows a box **"Needs attention"** above the devices, and the binary sensor **Needs attention** (with the list
in its attributes) is on while there is a problem. A problem is declared when
- a thermostat has been **unreachable** for 10 minutes,
- a thermostat **accepts no commands** (the retries keep failing) for 10 minutes,
- its **battery is low**, or
- its **valve has been fully open for 45 minutes but the room does not get warmer** although it is at least 1 degree
  below the wish (radiator cold: boiler, pump, valve?).

Each problem is also written to the log and fired as an event (`climate_assistant_event`, kind `problem`). Under
Settings → General → *Notification for problems* you can choose a Home Assistant notification or a `notify` service
(for example your phone); it is sent once when the problem appears (a Home Assistant notification is removed when it is solved).

## Presence (away mode)
Settings → General → *Presence*: add persons or device trackers. If none of them is home for the set time (default 10
minutes), all thermostats hold the temperature of the **Away** profile (never higher than their own target) and the
heating schedules pause; the header says "Away". When somebody comes home the plan applies again at once. Vacation and
summer mode take precedence. Leave the list empty to switch the feature off.

## Device history, learning and backup
- **History per thermostat:** expand a card (▾) to see the last 24 hours of room temperature, target and valve opening.
- **Window alert:** Settings → General → *Comfort & windows* → *Window alert after (min)* reports a window that keeps the heating paused for
  that long (a problem like those under *Needs attention*; also sent as a notification if you chose one).
- **Learning heat-up times (passive):** whenever a heating plan starts and the room is at least 1 degree below the target,
  the time until the room is within 0.3 degrees of it is recorded (disturbed runs - open window, manual change, mode
  changes - are dropped). Under *Settings → Rooms → (room) → TRVs → Preheat* you see the suggestion (median of the last observations,
  from three on) with an *Apply* button. **Nothing is changed automatically.**
- **Copy settings:** a thermostat or shutter can take over the settings of another one (window and door times, preheating;
  angles, positions, ventilation, sunset); nothing is stored until you press Save.
- **Backup:** *Settings → General → Backup* exports all settings as a JSON file; importing puts them into the settings
  unsaved, you apply them with Save.

## Central heating (condensing boiler, read only)
Settings → Heat generator: choose the **integration of your boiler** (for example myVAILLANT) and the matching entities are filled in
automatically (you can change each one; the gas meter you pick yourself), or pick the sensors of your boiler (outdoor temperature, flow temperature, boiler state, the gas meter in
kWh, and optionally heating curve, outdoor cut-off and minimum flow temperature as read-only values). If anything is set, a
**Heating** button appears next to the mode buttons. The page shows, over 7, 28 or 90 days:
- gas per day (heating and hot water) and **gas per heating degree day**,
- the share of hot water, **burner runs** per day and their length (from the pulses of the gas meter), and the share of the
  heating time the boiler burns **while all valves are shut**,
- the **most open valve against the outdoor temperature** and the **flow temperature against the outdoor temperature**:
  if the most open valve stays far below 50 % in mild weather, no room needs the high flow temperature,
- observations in plain words (for example "heating in warm weather"). They are observations, not instructions.

Nothing is controlled: Climate Assistant only reads. The data is kept for 400 days in its own file
(`.storage/climate_assistant_heating`). Notes: the gas meter can be the gas source of the **Energy dashboard** (Settings → Heat generator → Gas meter) or your own sensor;
it counts up in kWh (cubic metres are converted with a typical factor and are only an estimate) and **may fall back to zero**
(for example an ESPHome counter after an update): what it shows after the reset counts as consumption since the reset; short burner runs under about two minutes are missed because the meter only
reports every pulse; hot water and heating are told apart by the words in the boiler state ("heat..." / "dhw", "water").

### Recommendations and hot water (still read only)
The page also shows **recommendations to try**: a concrete value with the reasons and how sure the data makes it, for
example "lower the heating curve from 1.35 to 1.30" (the most open valve stays far below 60 % in heating weather and no room
was short of heat), "raise it" (a room was more than 1 degree below its target for a while although its valve was almost
fully open - comfort comes first), "lower the outdoor cut-off from 19 to 16 °C" (heating on mild days), tips on cycling and on
the circulation pump. With fewer than 7 heating days nothing is suggested. Climate Assistant changes **nothing** on the
boiler: you set one value yourself, wait 7 to 14 days and read the result under **Changes and effect** (gas per heating
degree day before and after, with a warning if the weather differed a lot).

Optionally (Settings → Heat generator) you add the hot water entities (storage temperature, target temperature, circulation pump,
special function such as boost or legionella protection): the page then shows the storage temperature, the hours the
circulation pump runs per day, how often the storage is recharged and the special functions.

### Gas pulse sensor, hot water active and diagnostics
- **Pulse sensor:** If your gas meter has a pulse sensor (a binary sensor that switches on/off on every pulse, for example
  "Live pulse" of an ESPHome gas meter), choose it under *Gas pulse sensor* and give the gas per pulse (usually 0.01 m³) and the
  energy per m³ (calorific value x conversion factor, see your gas bill, about 10.3 kWh/m³: 0.103 kWh per pulse). Climate Assistant counts the pulses
  itself and keeps its own kWh meter, which **never falls back to zero** (an ESPHome total does after an update) and
  recognises burner runs exactly; it takes precedence over a kWh meter. Every pulse is attributed to what the boiler does at that moment (heating or hot water, from the boiler state), so short hot water runs count correctly. Pulses while Home Assistant is down are missed.
- **Hot water active:** an optional entity that is on while hot water is being heated (for example "Domestic Hot Water 0").
  It takes precedence over the words of the boiler state, so hot water gas is no longer counted as heating when the chosen
  state is only the state of the heating circuit.
- **Diagnostics:** a card on the heating page shows what the analysis sees: what the boiler is doing now (heating / hot
  water), the gas meter (pulses today, time between pulses and the power derived from it, last change), the gas of today by
  kind and every chosen sensor with its value and how long ago it changed.

**Sensors.** With a heating set up, Climate Assistant adds sensors to its device: *Gas consumption*, *Gas consumption heating* and *Gas consumption hot water* (kWh, `total_increasing`, never falling back to zero, so they can be added to the Energy dashboard), *Gas power*, *Gas today*, *Gas per degree day*, *Hot water share*, *Burner runs today* and the binary sensors *Burner running* and *Hot water heating*. The sums start counting when you update to this version.

### Rooms: does the heat arrive?
A section on the heating page lists every room: how long its valve was fully open and, of that time, how long the room was
more than 1 degree below its target ("too cold with a wide open valve"), with the average shortfall and the outdoor and flow
temperature at that time. From the last 7 days it tells whether the lack of heat is a problem of **the whole house** (almost
all rooms; the heating curve may be too low, and "raise the heating curve" is recommended) or of **single rooms** (a local
reason: air in the radiator, a sticking valve, missing hydraulic balancing, a radiator that is too small; then the
recommendation is to check these radiators and the curve of the whole house is *not* raised).

### Applying a recommendation (on request only)
Settings → Heat generator → *Apply recommendations* (off by default) allows an **Apply** button on a recommendation. It writes
exactly the suggested value to the **number entity** of your boiler (heating curve or cut-off; a sensor cannot be written),
after a confirmation, and only if
- the recommendation is current (the backend checks it again),
- the value is inside the limits you set (empty = default: curve 0.8-1.6, cut-off 14-19 °C, minimum flow 25-40 °C) and inside
  what the entity itself allows, and the step is small (curve at most 0.15, cut-off 4 °C),
- the value was not already changed in the last 24 hours.

Your own values from before the first change are remembered; **Back to my values** puts them back. Every change is in the
log, and the effect appears under *Changes and effect*. There is no recommendation for the minimum flow temperature yet, so
nothing can be applied for it. Nothing is ever written without your click.

## Summer mode
Summer mode pauses all control and keeps every thermostat switched off: schedules, window handling and vacation mode do
nothing, and a thermostat that reboots into heating is switched off again. When it ends, every device gets its previous
target and mode back and the plans apply again.

- **With an entity you already have:** Settings → General → *Summer mode* → pick an `input_boolean`, `switch`,
  `binary_sensor` or `schedule`. "on" = summer mode, "off" = control resumes (an unavailable state keeps the last mode).
  For `input_boolean` and `switch` the button in the panel switches that entity; read-only entities are followed only.
- **Without one:** use the **Summer** button in the panel or the service `climate_assistant.set_summer_mode`.

**Outside summer mode a radiator thermostat is not left switched off.** If it is switched off (service
`climate_assistant.set_hvac_mode`, panel or on the device) or "off" is still stored as the wish, Climate Assistant sets it back to
heat and logs "Off ignored outside summer mode". Air conditioners (devices that can cool) are excluded. Switch it off under
Settings → General → *Never leave radiator thermostats switched off*.

```yaml
action: climate_assistant.set_summer_mode
data:
  enabled: true
```

## Areas and window contacts
Put your thermostats and your window/door sensors in the same Home Assistant area (Settings → Areas, labels &
zones). Climate Assistant then uses every `window`, `door`, `opening` and `garage_door` binary sensor of that area for
every thermostat in it: if one of the three windows in the living room opens, both radiator thermostats of the living
room switch off, and they switch back on only when all three are closed again. Under Settings → General (all devices) or Settings → Rooms (one thermostat) you can turn this
off globally or per device, and you can still add contacts to a single thermostat. The panel groups devices by floor and
area and shows each room's contacts and their state.

## Floors
Floors come from Home Assistant: Settings → Areas, labels & zones. Create floors there and assign your areas
(rooms) to them; a device uses the area of its entity or of its device. Devices without a floor are listed under
"No floor".

## Settings overview

What is set generally and what per device (Settings → Overview shows the same list in the panel). A value left empty
on a device falls back to the general one.

| Setting | General | Per thermostat | Per shutter |
|---|---|---|---|
| Profiles (comfort 21, eco 18, away 16 °C) | ✔ | | |
| Plan temperatures: target 21, setback 17, window open (empty = off) | ✔ | ✔ (own values) | |
| Never leave radiators switched off | ✔ | | |
| Summer / vacation mode entity, workday sensor | ✔ | | |
| Window contacts of the rooms automatically, ignored contacts, tilt threshold | ✔ | | |
| Window contacts of the device, room contacts on/off | | ✔ | ✔ (contacts of the window) |
| Window delay pause 30 s / resume 60 s | | ✔ | |
| External temperature sensor, valve sensor, preheating | | ✔ | |
| Brightness sensor and threshold (20000 lx) | ✔ | | |
| Outdoor temperature sensor and minimum (18 °C) | ✔ | | |
| Shading after 5 min, reopening after 15 min, pause after a manual move 60 min | ✔ | | |
| Daily open / close times (workday, free day) and positions | ✔ | | ✔ (own times, follow on/off) |
| Sunset: tick "Move at sunset" and its position | | | ✔ (only here) |
| Orientation, sun angle left / right (80°), minimum elevation (10°), shading position (30 %) | | | ✔ |
| Ventilation position while a window is open | | | ✔ |
| Schedules (heating or shutter, time windows with weekdays or workday / free day) | ✔ | assigned per device | assigned per device |

Windows have no settings of their own; they act through their contacts.

## Seeing what happens
- **Panel → list icon (top right):** every decision with time, device, category and a plain-language
  text. Filter by device, category (window, valve, plan, changes, commands, system, errors) or free text.
  The last 300 entries are kept across restarts.
- **Home Assistant log:** all entries are written at `info` level (errors as warnings). For more detail:
  ```yaml
  logger:
    logs:
      custom_components.climate_assistant: debug
  ```
- **Event bus:** each entry is also fired as `climate_assistant_event` (`entity_id`, `kind`, `category`,
  `message`, ...), usable in automations or the logbook.

## Installation (HACS)
1. HACS → Custom repositories → add this repository as *Integration*
2. Install "Climate Assistant" and restart Home Assistant
3. Settings → Devices & services → Add integration → **Climate Assistant**
4. Choose **one thermostat** – that is all the setup asks for. Open **Climate Assistant** in the sidebar and do the rest there: more devices, profile temperatures, heating plans, windows and doors, shutters, heating analysis.

Manual: copy `custom_components/climate_assistant` to `<config>/custom_components/`.

### Test a beta version
New features first appear as **beta versions** (pre-releases such as `0.58.0-beta.12`, listed in the [Releases](../../releases)). The stable version only changes when a beta has proven itself.
1. HACS → **Climate Assistant** → ⋮ (top right) → **Redownload**
2. Switch on **Show beta versions** and pick the newest `…-beta.N` version, then restart Home Assistant.
3. Back to stable: do the same and pick the newest version without `beta` in its name.

Betas are only tested with simulated devices before they are released: please report what you see in the [issues](../../issues) (what you did, what happened, the activity log of the panel helps). Back up your settings first (Settings → Backup). The development of betas happens on the branch `beta`; `main` always holds the stable version.

## Example
```yaml
action: climate_assistant.apply_profile
data:
  profile: away
```

## Releases
Bump `version` in `manifest.json` and `VERSION` in `const.py`, and add a `## [x.y.z] - date`
section to [CHANGELOG.md](CHANGELOG.md). When the pull request is merged and CI is green,
a tag `vx.y.z` and a GitHub release (with the changelog section as notes) are created automatically.

## Upgrading from "Heat Assistant"
The project was renamed and the integration's internal name changed from `heat_assistant` to
`climate_assistant`. Settings, devices, schedules and the stored state are taken over, but the integration has
to be added again:

1. Install the new version and remove the old `custom_components/heat_assistant` folder, then restart.
2. Settings → Devices & services → Add integration → **Climate Assistant** and confirm the pre-filled form.
3. Delete the old "Heat Assistant" entry and rename `heat_assistant.*` services and the
   `heat_assistant_event` event in your automations.

## Credits
The panel design is inspired by [glow-dashboard](https://github.com/deepblue120/glow-dashboard). The bundled font [Outfit](https://github.com/Outfitio/Outfit-Fonts) is licensed under the SIL Open Font License 1.1 (see `custom_components/climate_assistant/frontend/fonts/OFL.txt`).
