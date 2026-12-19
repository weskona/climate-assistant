"""One binary sensor per schedule (heating and shutters): on while the schedule is inside one of its time windows."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import CONF_SCHEDULES, DOMAIN
from .manager import ClimateManager


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    """Add a sensor for every schedule; schedules that are created later get theirs on the fly."""
    manager: ClimateManager = hass.data[DOMAIN][entry.entry_id]
    known: set[str] = set()

    @callback
    def _add_schedules() -> None:
        new = [sc["id"] for sc in manager.options.get(CONF_SCHEDULES, []) if sc.get("id") and sc["id"] not in known]
        if new:
            known.update(new)
            async_add_entities([ScheduleSensor(manager, entry, schedule_id) for schedule_id in new])

    async_add_entities([ProblemSensor(manager, entry)])
    _add_schedules()
    rooms: set[str] = set()

    @callback
    def _add_rooms() -> None:
        new = [a for a in {*manager.air_areas("humidity"), *manager.air_areas("co2")} if a not in rooms]
        if new:
            rooms.update(new)
            async_add_entities([cls(manager, entry, area) for area in sorted(new) for cls in (RoomMouldSensor, RoomAiringSensor)])

    _add_rooms()
    entry.async_on_unload(manager.async_add_listener(_add_rooms))
    heating_done = False

    @callback
    def _add_heating() -> None:
        nonlocal heating_done
        if manager.heating.configured() and not heating_done:
            heating_done = True
            async_add_entities([BurnerSensor(manager, entry), HotWaterHeatingSensor(manager, entry)])
        elif not manager.heating.configured() and heating_done:
            heating_done = False
            from .sensor import _remove_heating_entities

            _remove_heating_entities(hass, entry, "binary_sensor")

    _add_heating()
    entry.async_on_unload(manager.async_add_listener(_add_heating))
    entry.async_on_unload(manager.async_add_listener(_add_schedules))


class ProblemSensor(BinarySensorEntity):
    """On while something needs attention (a device offline, a low battery, a cold radiator ...); the attributes list it."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "problems"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        self._manager = manager
        self._attr_unique_id = f"{entry.entry_id}_problems"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="Climate Assistant", entry_type=DeviceEntryType.SERVICE
        )

    @property
    def is_on(self) -> bool:
        return bool(self._manager.monitor.active())

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        problems = self._manager.monitor.active()
        return {
            "count": len(problems),
            "problems": [
                {**p, "name": (self._manager.hass.states.get(p["entity_id"]) or None) and self._manager.hass.states.get(p["entity_id"]).name,
                 "text": self._manager.monitor.text(p["entity_id"], p["kind"], p)}
                for p in problems
            ],
        }

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._manager.async_add_listener(self.async_write_ha_state))


class ScheduleSensor(BinarySensorEntity):
    """On while the schedule is inside a time window; the attributes tell what it controls and when it changes next."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "schedule"
    _attr_icon = "mdi:calendar-clock"

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, schedule_id: str) -> None:
        self._manager = manager
        self._schedule_id = schedule_id
        self._attr_unique_id = f"{entry.entry_id}_schedule_{schedule_id}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="Climate Assistant", entry_type=DeviceEntryType.SERVICE
        )
        self._attr_translation_placeholders = {"name": self._name()}

    def _schedule(self) -> dict[str, Any] | None:
        return next((sc for sc in self._manager.options.get(CONF_SCHEDULES, []) if sc.get("id") == self._schedule_id), None)

    def _name(self) -> str:
        schedule = self._schedule()
        return (schedule.get("name") if schedule else None) or self._schedule_id

    @property
    def available(self) -> bool:
        return self._schedule() is not None

    @property
    def is_on(self) -> bool | None:
        schedule = self._schedule()
        return self._manager.schedule_state(schedule)[0] if schedule else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        schedule = self._schedule()
        if schedule is None:
            return {}
        _, change = self._manager.schedule_state(schedule)
        hass = self._manager.hass
        names = []
        for entity_id in schedule.get("entities", []):
            state = hass.states.get(entity_id)
            names.append(state.name if state else entity_id)
        return {
            "kind": {"cover": "shutters", "ac": "ac"}.get(schedule.get("kind"), "heating"),
            "enabled": schedule.get("enabled", True),
            "next_event": change,  # like the schedule helpers of Home Assistant: when the state changes next
            "devices": sorted(names),
            "entities": list(schedule.get("entities", [])),
            "windows": [
                {k: v for k, v in entry.items() if k in ("days", "daytype", "start", "end") and v not in (None, "", [])}
                for entry in schedule.get("entries", [])
            ],
        }

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._manager.async_add_listener(self._changed))

    @callback
    def _changed(self) -> None:
        if self._schedule() is None:  # the schedule was deleted: take its sensor away too
            registry = er.async_get(self._manager.hass)
            if self.entity_id and registry.async_get(self.entity_id):
                registry.async_remove(self.entity_id)
            return
        self._attr_translation_placeholders = {"name": self._name()}  # follows a renamed schedule
        self.async_write_ha_state()


class _HeatingBinary(BinarySensorEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_device_class = BinarySensorDeviceClass.RUNNING
    key = ""

    def __init__(self, manager: ClimateManager, entry: ConfigEntry) -> None:
        self._manager = manager
        self._attr_translation_key = self.key
        self._attr_unique_id = f"{entry.entry_id}_heating_{self.key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="Climate Assistant", entry_type=DeviceEntryType.SERVICE
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._manager.async_add_listener(self._changed))

    @callback
    def _changed(self) -> None:
        self.async_write_ha_state()


class BurnerSensor(_HeatingBinary):
    """On while the burner runs (gas pulses are coming in)."""

    key = "burner"

    @property
    def is_on(self) -> bool | None:
        return self._manager.heating.burning()


class HotWaterHeatingSensor(_HeatingBinary):
    """On while the boiler heats the hot water storage."""

    key = "hot_water_heating"

    @property
    def is_on(self) -> bool | None:
        return self._manager.heating.heating_hot_water()


class _RoomAirBinary(BinarySensorEntity):
    """A yes/no about the air of one room."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _key = ""

    def __init__(self, manager: ClimateManager, entry: ConfigEntry, area_id: str) -> None:
        self._manager = manager
        self._area_id = area_id
        self._attr_unique_id = f"{entry.entry_id}_{self._key}_{area_id}"
        self._attr_translation_key = self._key
        self._attr_translation_placeholders = {"area": self._area_name()}
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="Climate Assistant", entry_type=DeviceEntryType.SERVICE
        )

    def _area_name(self) -> str:
        area = ar.async_get(self._manager.hass).async_get_area(self._area_id)
        return area.name if area else self._area_id

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._manager.async_add_listener(self._changed))

    @callback
    def _changed(self) -> None:
        self._attr_translation_placeholders = {"area": self._area_name()}
        self.async_write_ha_state()


class RoomMouldSensor(_RoomAirBinary):
    """Risk of mould: on while the problem "mould risk" of the room is declared (humidity high for hours)."""

    _key = "room_mould"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    @property
    def is_on(self) -> bool:
        return bool(self._manager.room_air(self._area_id)["mould"])

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        air = self._manager.room_air(self._area_id)
        return {"humidity": air["humidity"], "dew_point": air["dew_point"]}


class RoomAiringSensor(_RoomAirBinary):
    """Airing is advised: humid inside and drier outside, or the CO2 is high (window closed)."""

    _key = "room_airing"

    @property
    def is_on(self) -> bool:
        return bool(self._manager.room_air(self._area_id)["vent"])
