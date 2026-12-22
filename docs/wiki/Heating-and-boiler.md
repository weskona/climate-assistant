# Heating and boiler

Settings: **Settings → Heat generator**. The central heating is read only (nothing is switched on the boiler) unless you apply a recommendation yourself.

Choose the entities of your boiler: outdoor temperature, flow, return, gas meter (or pulse sensor), hot water temperature and, if available, the boiler state.

## Boiler mode without a state entity
If your boiler has no "state" entity, Climate Assistant can derive the mode itself. Choose **Power consumption of the boiler (W)** (a W or kW sensor). Without a state entity it then tells:

- **Standby:** power below the limit (default 30 W).
- **Hot water:** the boiler works and the return is at least 3 K above the flow, or the hot water temperature rises by at least 1.5 K per 10 minutes.
- **Heating:** the boiler works and there is no sign of hot water.

All three limits are adjustable. The heating page marks the mode as "from measurements". A chosen state entity always wins. Short power peaks (for example a condensate pump) above the limit can show "heating" briefly in standby.
