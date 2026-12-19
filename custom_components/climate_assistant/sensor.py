"""Sensors: temperatures of the house, every floor and every room, and the number of open and tilted windows."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import floor_registry as fr
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .manager import ClimateManager


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    """Add the house sensor and one sensor per floor and room; those that appear later are added on the fly."""
    manager: ClimateManager = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([HouseTemperatureSensor(manager, entry), OpenWindowsSensor(manager, entry), TiltedWindowsSensor(manager, entry),
                        OpenCoversSensor(manager, entry), ClosedCoversSensor(manager, entry)])
    known: set[str] = set()

    @callback
    def _add_groups() -> None:
        new: list[SensorEntity] = []
        if manager.heating.configured() and "heating" not in known:
            known.add("heating")
            new.extend(cls(manager, entry) for cls in HEATING_SENSORS)
        elif not manager.heating.configured() and "heating" in known:
            known.discard("heating")
            _remove_heating_entities(hass, entry, "sensor")  # the heating was taken out of the settings: no dead sensors left behind
        for area in manager.areas():
            if f"area:{area}" not in known:
                known.add(f"area:{area}")
                new.append(RoomTemperatureSensor(manager, entry, area))
        for area in manager.air_areas("humidity"):
            if f"hum:{area}" not in known:
                known.add(f"hum:{area}")
                new.append(RoomHumiditySensor(manager, entry, area))
        for area in manager.air_areas("co2"):
            if f"co2:{area}" not in known:
                known.add(f"co2:{area}")
                new.append(RoomCo2Sensor(manager, entry, area))
        for area in manager.areas():
            for cls in ROOM_EVAL_SENSORS:
                if f"{cls.KEY}:{area}" not in known and any(manager.device_type(e) != "ac" for e in manager.entities if manager._entity_area.get(e) == area):
                    known.add(f"{cls.KEY}:{area}")
                    new.append(cls(manager, entry, area))
        for floor in manager.floors():
            if f"floor:{floor}" not in known:
                known.add(f"floor:{floor}")
                new.append(FloorTemperatureSensor(manager, entry, floor))
        if new:
            async_add_entities(new)

    _add_groups()
    entry.async_on_unload(manager.async_add_listener(_add_groups))


def _remove_heating_entities(hass: HomeAssistant, entry: ConfigEntry, domain: str) -> None:
    registry = er.async_get(hass)
    prefix = f"{entry.entry_id}_heating_"
    for entity in list(er.async_entries_for_config_entry(registry, entry.entry_id)):
        if entity.domain == domain and entity.unique_id.startswith(prefix):
            registry.async_remove(entity.entity_id)


class _BaseSensor(SensorEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        self._manager = manager
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="Climate Assistant", entry_type=DeviceEntryType.SERVICE
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._manager.async_add_listener(self._changed))

    @callback
    def _changed(self) -> None:
        self.async_write_ha_state()


class _TemperatureSensor(_BaseSensor):
    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_suggested_display_precision = 1

    @property
    def native_unit_of_measurement(self) -> str:
        return self._manager.hass.config.units.temperature_unit


class _CountSensor(_BaseSensor):
    """A count with the things that were counted in the attributes."""

    _attr_state_class = SensorStateClass.MEASUREMENT
    _state_key = "open"
    _list_key = "windows"  # attribute with the names
    _by_device = True  # name windows by their device, shutters by their entity

    def _ids(self) -> list[str]:
        raise NotImplementedError

    @property
    def native_value(self) -> int:
        return len(self._ids())

    def _describe(self, entity_id: str) -> dict[str, str]:
        """Name of the window's device (else of its entity), its area and the contact entity."""
        hass = self._manager.hass
        entry = er.async_get(hass).async_get(entity_id)
        device = dr.async_get(hass).async_get(entry.device_id) if entry and entry.device_id else None
        state = hass.states.get(entity_id)
        name = (device.name_by_user or device.name) if device and self._by_device else None
        area_id = self._manager._area_of(entry) if entry else None
        area = ar.async_get(hass).async_get_area(area_id) if area_id else None
        return {"name": name or (state.name if state else entity_id), "area": area.name if area else "", "entity_id": entity_id}

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        devices = sorted((self._describe(e) for e in self._ids()), key=lambda d: (d["area"], d["name"]))
        return {
            self._list_key: [f"{d['name']} ({d['area']})" if d["area"] else d["name"] for d in devices],  # by name
            "devices" if self._by_device else "entities": devices,
        }


class _WindowCountSensor(_CountSensor):
    """Number of windows in one state; every window device is counted once (tilted, else open, else closed)."""

    def _ids(self) -> list[str]:
        return self._manager.window_status()[self._state_key]


class _CoverCountSensor(_CountSensor):
    """Number of shutters under control that are open (position above 0) or closed."""

    _list_key = "shutters"
    _by_device = False

    def _ids(self) -> list[str]:
        return self._manager.covers.status()[self._state_key]


class OpenCoversSensor(_CoverCountSensor):
    _attr_translation_key = "open_covers"
    _attr_icon = "mdi:window-shutter-open"
    _state_key = "open"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry)
        self._attr_unique_id = f"{entry.entry_id}_open_covers"


class ClosedCoversSensor(_CoverCountSensor):
    _attr_translation_key = "closed_covers"
    _attr_icon = "mdi:window-shutter"
    _state_key = "closed"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry)
        self._attr_unique_id = f"{entry.entry_id}_closed_covers"


class OpenWindowsSensor(_WindowCountSensor):
    _attr_translation_key = "open_windows"
    _attr_icon = "mdi:window-open-variant"
    _state_key = "open"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry)
        self._attr_unique_id = f"{entry.entry_id}_open_windows"


class TiltedWindowsSensor(_WindowCountSensor):
    _attr_translation_key = "tilted_windows"
    _attr_icon = "mdi:window-open"
    _state_key = "tilted"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry)
        self._attr_unique_id = f"{entry.entry_id}_tilted_windows"


class HouseTemperatureSensor(_TemperatureSensor):
    """Average temperature of all managed devices."""

    _attr_translation_key = "house_temperature"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry)
        self._attr_unique_id = f"{entry.entry_id}_house_temperature"

    @property
    def native_value(self) -> float | None:
        sample = self._manager.house_temperature()
        return sample[0] if sample else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sample = self._manager.house_temperature()
        return {"devices": len(self._manager.entities), "heating": sample[1] if sample else 0}


class RoomTemperatureSensor(_TemperatureSensor):
    """Average temperature of the managed devices in one area."""

    _attr_translation_key = "room_temperature"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, area_id: str) -> None:
        super().__init__(manager, entry)
        self._area_id = area_id
        self._attr_unique_id = f"{entry.entry_id}_area_{area_id}"
        self._attr_translation_placeholders = {"area": self._area_name()}

    def _area_name(self) -> str:
        area = ar.async_get(self._manager.hass).async_get_area(self._area_id)
        return area.name if area else self._area_id

    @property
    def native_value(self) -> float | None:
        return self._manager.area_temperature(self._area_id)

    @property
    def available(self) -> bool:
        return self.native_value is not None

    @callback
    def _changed(self) -> None:
        self._attr_translation_placeholders = {"area": self._area_name()}  # follows a renamed area
        super()._changed()


class _RoomAirSensor(_BaseSensor):
    """A reading of the air of one room (the average over what its thermostats' sensors report)."""

    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, area_id: str, key: str) -> None:
        super().__init__(manager, entry)
        self._area_id = area_id
        self._attr_unique_id = f"{entry.entry_id}_{key}_{area_id}"
        self._attr_translation_placeholders = {"area": self._area_name()}

    def _area_name(self) -> str:
        area = ar.async_get(self._manager.hass).async_get_area(self._area_id)
        return area.name if area else self._area_id

    @property
    def _air(self) -> dict[str, Any]:
        return self._manager.room_air(self._area_id)

    @callback
    def _changed(self) -> None:
        self._attr_translation_placeholders = {"area": self._area_name()}
        super()._changed()


class RoomHumiditySensor(_RoomAirSensor):
    """Relative humidity of one room, with the dew point as an attribute."""

    _attr_translation_key = "room_humidity"
    _attr_device_class = SensorDeviceClass.HUMIDITY
    _attr_native_unit_of_measurement = "%"
    _attr_suggested_display_precision = 0

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, area_id: str) -> None:
        super().__init__(manager, entry, area_id, "humidity")

    @property
    def native_value(self) -> float | None:
        value = self._air["humidity"]
        return None if value is None else round(value, 1)

    @property
    def available(self) -> bool:
        return self.native_value is not None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"dew_point": self._air["dew_point"], "humidity_boost": self._air["boost"]}


class RoomCo2Sensor(_RoomAirSensor):
    """CO2 concentration of one room."""

    _attr_translation_key = "room_co2"
    _attr_device_class = SensorDeviceClass.CO2
    _attr_native_unit_of_measurement = "ppm"
    _attr_suggested_display_precision = 0

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, area_id: str) -> None:
        super().__init__(manager, entry, area_id, "co2")

    @property
    def native_value(self) -> float | None:
        value = self._air["co2"]
        return None if value is None else round(value)

    @property
    def available(self) -> bool:
        return self.native_value is not None


class _RoomEvalSensor(_RoomAirSensor):
    """A figure of the room evaluation (the last 7 days); empty until enough history is collected."""

    KEY = ""
    PATH: tuple[str, str] = ("", "")
    SCALE = 1.0
    _attr_suggested_display_precision = 0

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, area_id: str) -> None:
        super().__init__(manager, entry, area_id, self.KEY)
        self._attr_translation_key = self.KEY

    @property
    def _eval(self) -> dict[str, Any]:
        return self._manager.room_eval(self._area_id)

    @property
    def native_value(self) -> float | None:
        part, field = self.PATH
        data = self._eval.get(part) if part else self._eval
        value = (data or {}).get(field)
        return None if value is None else round(value * self.SCALE, 1)

    @property
    def available(self) -> bool:
        return self.native_value is not None


class RoomScoreSensor(_RoomEvalSensor):
    KEY = "room_score"
    PATH = ("", "score")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"notes": [n[0] for n in self._eval.get("notes", [])]}


class RoomComfortSensor(_RoomEvalSensor):
    KEY = "room_comfort"
    PATH = ("comfort", "overall")
    SCALE = 100
    _attr_native_unit_of_measurement = "%"

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        c = self._eval.get("comfort") or {}
        return {"day": c.get("day"), "night": c.get("night"), "deviation": c.get("deviation")}


class RoomHeatupSensor(_RoomEvalSensor):
    KEY = "room_heatup"
    PATH = ("preheat", "per_degree")
    _attr_native_unit_of_measurement = "min/K"


class RoomCoolingSensor(_RoomEvalSensor):
    KEY = "room_cooling"
    PATH = ("cooldown", "tau")
    _attr_native_unit_of_measurement = "h"

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"rating": (self._eval.get("cooldown") or {}).get("rating")}


class RoomAiringSensor(_RoomEvalSensor):
    KEY = "room_airing_per_day"
    PATH = ("windows", "per_day")
    _attr_suggested_display_precision = 1


ROOM_EVAL_SENSORS = (RoomScoreSensor, RoomComfortSensor, RoomHeatupSensor, RoomCoolingSensor, RoomAiringSensor)


class FloorTemperatureSensor(_TemperatureSensor):
    """Average temperature of the managed devices on one floor."""

    _attr_translation_key = "floor_temperature"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, floor_id: str) -> None:
        super().__init__(manager, entry)
        self._floor_id = floor_id
        self._attr_unique_id = f"{entry.entry_id}_floor_{floor_id}"
        self._attr_translation_placeholders = {"floor": self._floor_name()}

    def _floor_name(self) -> str:
        floor = fr.async_get(self._manager.hass).async_get_floor(self._floor_id)
        return floor.name if floor else self._floor_id

    @property
    def native_value(self) -> float | None:
        return self._manager.floor_temperature(self._floor_id)

    @property
    def available(self) -> bool:
        return self.native_value is not None

    @callback
    def _changed(self) -> None:
        self._attr_translation_placeholders = {"floor": self._floor_name()}  # follows a renamed floor
        super()._changed()


class _HeatingSensor(_BaseSensor):
    """A figure of the heating analysis (only there while a heating is set up)."""

    _ENERGY_KEYS = {
        "gas_total": "energy_total", "gas_heating_total": "energy_heating_total", "gas_hot_water_total": "energy_hot_water_total",
        "gas_power": "energy_power", "gas_today": "energy_today", "gas_per_degree_day": "energy_per_degree_day",
    }

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, key: str) -> None:
        super().__init__(manager, entry)
        # a heat pump or another generator does not burn gas: the names say energy (same entities, same unique ids)
        self._attr_translation_key = key if manager.heating.heating_type() == "gas" else self._ENERGY_KEYS.get(key, key)
        self._attr_unique_id = f"{entry.entry_id}_heating_{key}"


class _GasTotalSensor(_HeatingSensor):
    """Gas energy counted by Climate Assistant; it never falls back, so the Energy dashboard can use it."""

    _attr_device_class = SensorDeviceClass.ENERGY
    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_native_unit_of_measurement = "kWh"
    _attr_suggested_display_precision = 1
    part = "kwh"

    @property
    def native_value(self) -> float | None:
        if not self._manager.heating.configured():
            return None
        return self._manager.heating.totals()[self.part]


class GasTotalSensor(_GasTotalSensor):
    part = "kwh"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "gas_total")


class GasHeatingTotalSensor(_GasTotalSensor):
    part = "heat"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "gas_heating_total")


class GasHotWaterTotalSensor(_GasTotalSensor):
    part = "dhw"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "gas_hot_water_total")


class GasPowerSensor(_HeatingSensor):
    _attr_device_class = SensorDeviceClass.POWER
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = "kW"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "gas_power")

    @property
    def native_value(self) -> float | None:
        return self._manager.heating.power_kw()


class _KpiSensor(_HeatingSensor):
    """A figure of the report (needs some days of data for most of them)."""

    field = ""
    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> float | None:
        if not self._manager.heating.configured():
            return None
        value = self._manager.heating.kpis().get(self.field)
        return value if isinstance(value, (int, float)) else None


class GasTodaySensor(_KpiSensor):
    field = "today_kwh"
    _attr_native_unit_of_measurement = "kWh"
    _attr_suggested_display_precision = 1

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "gas_today")


class GasPerDegreeDaySensor(_KpiSensor):
    field = "kwh_per_hdd_7"
    _attr_native_unit_of_measurement = "kWh/Gt"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "gas_per_degree_day")


class HotWaterShareSensor(_KpiSensor):
    field = "dhw_share_7"
    _attr_native_unit_of_measurement = "%"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "hot_water_share")


class BurnerCyclesSensor(_HeatingSensor):
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        super().__init__(manager, entry, "burner_cycles")

    @property
    def native_value(self) -> int | None:
        if not self._manager.heating.configured():
            return None
        return self._manager.heating.cycles_today()


HEATING_SENSORS = (GasTotalSensor, GasHeatingTotalSensor, GasHotWaterTotalSensor, GasPowerSensor, GasTodaySensor,
                   GasPerDegreeDaySensor, HotWaterShareSensor, BurnerCyclesSensor)
