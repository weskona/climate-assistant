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
        for area in manager.areas():
            if f"area:{area}" not in known:
                known.add(f"area:{area}")
                new.append(RoomTemperatureSensor(manager, entry, area))
        for floor in manager.floors():
            if f"floor:{floor}" not in known:
                known.add(f"floor:{floor}")
                new.append(FloorTemperatureSensor(manager, entry, floor))
        if new:
            async_add_entities(new)

    _add_groups()
    entry.async_on_unload(manager.async_add_listener(_add_groups))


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
