# Heating and boiler

Settings: **Settings → Heat generator**. The central heating is read only (nothing is switched on the boiler) unless you apply a recommendation yourself.

Choose the entities of your boiler: outdoor temperature, flow, return, gas meter (or pulse sensor), hot water temperature and, if available, the boiler state.

## Boiler mode without a state entity
If your boiler has no "state" entity, Climate Assistant can derive the mode itself. Choose **Power consumption of the boiler (W)** (a W or kW sensor). Without a state entity it then tells:

- **Standby:** power below the limit (default 30 W).
- **Hot water:** the boiler works and the return is at least 3 K above the flow, or the hot water temperature rises by at least 1.5 K per 10 minutes.
- **Heating:** the boiler works and there is no sign of hot water.

All three limits are adjustable. The heating page marks the mode as "from measurements". A chosen state entity always wins. Short power peaks (for example a condensate pump) above the limit can show "heating" briefly in standby.

## History from the recorder
Climate Assistant only counts since it runs. **Settings → Heat generator → Gas meter → Rebuild the history from the recorder** recalculates the past once, on request: the last days (as far as the recorder keeps states, usually about 10) exactly in steps of five minutes, older days as an approximation from the hourly long-term statistics (not with a boiler state sensor). Days measured live are never overwritten. It needs the gas meter (not a pulse sensor) and a power or state sensor, and the sensors must not be excluded from the recorder.

## Rooms under the roof (dormers)
In the heat load of a room (Settings → Heat generator → Heat load) tick **Room under the roof / with dormers**. Two fields appear: the **roof area above the room** (the sloping area replaces the room size as the ceiling area; choose "an insulated roof" as the ceiling) and the **dormer walls** (cheeks and front without the windows; they count as outside wall). Use the mean room height (volume divided by floor area) as the room height. Without the tick the calculation is as before. A figure from a heat load report in "Heat load from heat load report" replaces the whole calculation.
