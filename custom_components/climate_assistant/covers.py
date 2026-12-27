"""Shutters: shading by sun position and window orientation, and a ventilation position.

Shading: while the sun is high enough, shines onto the window (azimuth within a range of the direction the window
faces), is bright enough (optional lux sensor) and the room is warm enough (optional), the shutter moves to its
shading position; when the conditions are gone for a while it goes back to where it was. A manual move pauses the
automation for a while. Nothing is moved while a window or door of the shutter is open.

Daily times: shutters open and close at default times that differ between workdays (Workday sensor, else Monday to
Friday) and free days. Closing waits while a window or door of the shutter is open.

Sunset: at sunset a shutter can move to its own position (e.g. a dusk position), unless the daily closing time has
passed already.

Ventilation: if a shutter is lower than its ventilation position and its window is opened, it goes to the ventilation
position and returns to where it was once the window is closed again.
"""

from __future__ import annotations

import logging
import random
from datetime import timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.components.cover import CoverEntityFeature
from homeassistant.const import STATE_ON
from homeassistant.core import CALLBACK_TYPE
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.sun import get_astral_event_date
from homeassistant.util import dt as dt_util

from .contacts import contact_open
from .const import (
    CONF_COVER_SETTINGS,
    CONF_WEATHER,
    CONF_SCHEDULES,
    CONF_WORKDAY_ENTITY,
    COVER_CLOSE_MODE,
    COVER_DARK_POSITION,
    COVER_LIFT_ON_OPEN,
    COVER_LOCKOUT,
    COVER_VAC_JITTER,
    COVER_VAC_OPEN,
    COVER_CLOSE_POSITION,
    COVER_OPEN_MODE,
    COVER_SUNRISE_OFFSET,
    COVER_SUNSET_OFFSET,
    COVER_DAILY,
    COVER_OPEN_POSITION,
    COVER_SUNSET_POSITION,
    CONF_COVERS,
    COVER_AZIMUTH,
    COVER_CONTACTS,
    COVER_NO_CONTACTS,
    COVER_SUNSET_FOLLOW,
    COVER_LUX_SENSOR,
    COVER_LUX_THRESHOLD,
    COVER_MANUAL_PAUSE,
    COVER_FORECAST_FROM,
    COVER_FORECAST_HIGH,
    COVER_FORECAST_OUTDOOR,
    COVER_FORECAST_WEATHER,
    COVER_OUTDOOR_MIN,
    COVER_OUTDOOR_SENSOR,
    COVER_MIN_ELEVATION,
    COVER_OPEN_DELAY,
    COVER_LEFT,
    COVER_RANGE,
    COVER_RIGHT,
    COVER_SHADE_DELAY,
    COVER_SHADE_POSITION,
    COVER_TV_ENTITY,
    COVER_TV_FROM,
    COVER_TV_POSITION,
    COVER_TV_POWER,
    COVER_TV_TO,
    COVER_VENT_POSITION,
    DEFAULT_COVER,
    DEFAULT_COVER_SETTINGS,
)

if TYPE_CHECKING:
    from .manager import ClimateManager

_LOGGER = logging.getLogger(__name__)
_UNKNOWN = ("unknown", "unavailable", None)
_MOVING = ("opening", "closing")
_VENT_RESTORE_DELAY = 20  # seconds the window must stay closed before the shutter goes back
_START_GRACE = 180  # seconds after (re)start in which nothing is trusted yet: contacts and shutters may still report stale values
_SETTLE = 90  # seconds after our own command before a different position counts as a manual move
_TOLERANCE = 5  # percent difference that counts as "moved"


def _minutes(value: Any) -> int | None:
    """Minutes since midnight for "HH:MM", else None."""
    try:
        hour, minute = str(value).split(":")[:2]
        hour, minute = int(hour), int(minute)
    except ValueError:
        return None
    return hour * 60 + minute if 0 <= hour < 24 and 0 <= minute < 60 else None


def angle_difference(a: float, b: float) -> float:
    """Smallest difference between two compass angles in degrees (0..180)."""
    diff = abs(a - b) % 360
    return 360 - diff if diff > 180 else diff


class CoverController:
    """Runs the shading and ventilation logic for the configured shutters."""

    def __init__(self, manager: ClimateManager) -> None:
        self.m = manager
        self.hass = manager.hass
        self._timers: dict[str, CALLBACK_TYPE] = {}
        self._want: dict[str, tuple[bool, float]] = {}  # entity -> (wanted shading, since)
        self._forecast_high: float | None = None  # today's forecast high (only asked when the early shading is set)
        self._forecast_asked = None
        self._now = None  # the time of the evaluation that is running (commands are stamped with it)
        self._last_eval = None  # the time of the last evaluation
        self._logged: dict[str, float] = {}  # shutter -> the position last written to the log
        self._grace: CALLBACK_TYPE | None = None  # running while the start-up protection is active
        self._days: dict[str, bool] = {}  # date -> workday, for yesterday .. +7 days (from the Workday integration)
        self._days_stamp: tuple[str, float] | None = None

    # ------------------------------------------------------------ daily times
    def is_workday(self, local) -> bool:
        """Workday according to the Workday sensor; without a usable sensor Monday to Friday count."""
        entity = self.m.options.get(CONF_WORKDAY_ENTITY)
        state = self.hass.states.get(entity) if entity else None
        if state is not None and state.state in (STATE_ON, "off"):
            return state.state == STATE_ON
        return local.weekday() < 5

    def times(self, entity_id: str, workday: bool) -> tuple[str | None, str | None]:
        """Default opening and closing time ("HH:MM" or None) for this kind of day (for shutters without a schedule)."""
        kind = "workday" if workday else "free"
        general = self.settings()
        out = []
        for what in ("open", "close"):
            value = general.get(f"{what}_{kind}")
            out.append(value if _minutes(value) is not None else None)
        return out[0], out[1]

    # ------------------------------------------------------------- schedules
    def schedules(self, entity_id: str) -> list[dict[str, Any]]:
        """The enabled shutter schedules this shutter belongs to."""
        return [
            sc for sc in self.m.options.get(CONF_SCHEDULES, [])
            if sc.get("kind") == "cover" and sc.get("enabled", True) and entity_id in sc.get("entities", [])
        ]

    def workday_on(self, day, workday: bool | None = None) -> bool:
        """Is this day a workday? Today (``workday`` given) by the Workday sensor, a nearby day by the calendar of the Workday
        integration (``workday.check_date``, read by ``async_refresh_days``), else Monday to Friday."""
        if workday is not None:
            return workday
        known = self._days.get(day.isoformat())
        return day.weekday() < 5 if known is None else known

    def _applies(self, entry: dict[str, Any], day, workday: bool | None) -> bool:
        """Does a schedule entry apply on this day? Entries are for weekdays, workdays / free days, or the last workday before a
        free day / the last free day before a workday (the entries of those override "workday" / "free" on such a day)."""
        daytype = entry.get("daytype")
        if daytype in ("workday", "free", "last_workday", "last_free"):
            work = self.workday_on(day, workday)
            if daytype == "workday":
                return work and not (entry.get("_override") and not self.workday_on(day + timedelta(days=1)))
            if daytype == "free":
                return not work and not (entry.get("_override") and self.workday_on(day + timedelta(days=1)))
            tomorrow = self.workday_on(day + timedelta(days=1))
            return work and not tomorrow if daytype == "last_workday" else (not work and tomorrow)
        return day.weekday() in entry.get("days", [])

    @staticmethod
    def prepared(entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """The entries of a plan, with "workday" / "free" told whether a "last workday" / "last free day" entry overrides them."""
        last_work = any(e.get("daytype") == "last_workday" for e in entries)
        last_free = any(e.get("daytype") == "last_free" for e in entries)
        return [({**e, "_override": last_work} if e.get("daytype") == "workday" and last_work else {**e, "_override": last_free} if e.get("daytype") == "free" and last_free else e) for e in entries]

    async def async_refresh_days(self) -> None:
        """Once in a while (and when the day changes): which of yesterday .. +7 days are workdays, from the Workday integration."""
        entity = self.m.options.get(CONF_WORKDAY_ENTITY)
        today = dt_util.now().date()
        stamp = (today.isoformat(), dt_util.utcnow().timestamp())
        if self._days_stamp and self._days_stamp[0] == stamp[0] and stamp[1] - self._days_stamp[1] < 6 * 3600:
            return
        self._days_stamp = stamp
        if not entity or not self.hass.services.has_service("workday", "check_date"):
            self._days = {}
            return
        days: dict[str, bool] = {}
        for offset in range(-1, 9):
            day = today + timedelta(days=offset)
            try:
                result = await self.hass.services.async_call("workday", "check_date", {"entity_id": entity, "check_date": day.isoformat()}, blocking=True, return_response=True)
            except Exception:  # noqa: BLE001 - an older Workday integration: Monday to Friday count
                self._days = {}
                return
            value = ((result or {}).get(entity) or {}).get("workday")
            if isinstance(value, bool):
                days[day.isoformat()] = value
        self._days = days

    def _offset(self, entity_id: str, key: str) -> int:
        """Minutes after (+) / before (-) sunrise or sunset: the shutter's own value, else the general one, else 0."""
        for source in (self.cfg(entity_id), self.settings()):
            value = source.get(key)
            if value not in (None, ""):
                try:
                    return int(float(value))
                except (TypeError, ValueError):
                    continue
        return 0

    def sun_minute(self, local, event: str, offset: int = 0) -> int | None:
        """Minute of the (local) day of sunrise / sunset plus the offset; None where the sun does not rise or set."""
        try:
            moment = get_astral_event_date(self.hass, event, local.date())
        except Exception:  # noqa: BLE001 - no location known
            return None
        if moment is None:
            return None
        at = dt_util.as_local(moment) + timedelta(minutes=offset)
        return at.hour * 60 + at.minute if at.date() == local.date() else None

    def _sun_events(self, entity_id: str, local, events: list[tuple[int, str, float | None]]) -> list[tuple[int, str, float | None]]:
        """The opening/closing events of a shutter that follows the sun.

        Opening "sunrise": at sunrise, but not before its time; with a dark position it first goes to that position at its time
        when that is before sunrise. "before_sunrise": at its time, only on days that is before sunrise. "never": no daily opening.
        Closing "sunset": exactly at sunset (also without a closing time). "sunset_late": at sunset, but not before its time."""
        cfg = self.cfg(entity_id)
        open_mode, close_mode = cfg.get(COVER_OPEN_MODE) or "time", cfg.get(COVER_CLOSE_MODE) or "time"
        if open_mode == "time" and close_mode == "time":
            return events
        rise = self.sun_minute(local, "sunrise", self._offset(entity_id, COVER_SUNRISE_OFFSET)) if open_mode in ("sunrise", "before_sunrise") else None
        sets = self.sun_minute(local, "sunset", self._offset(entity_id, COVER_SUNSET_OFFSET)) if close_mode in ("sunset", "sunset_late") else None
        dark = cfg.get(COVER_DARK_POSITION)
        dark = None if dark in (None, "") else float(dark)
        out: list[tuple[int, str, float | None]] = []
        closes = False
        for minute, kind, position in events:
            if kind == "open":
                if open_mode == "never":
                    continue
                if open_mode == "before_sunrise":
                    if rise is not None and minute >= rise:
                        continue  # the time is not before sunrise: no opening today
                elif rise is not None and open_mode == "sunrise":
                    if minute < rise and dark is not None:
                        out.append((minute, kind, dark))  # still dark: only to the dark position, the sunrise opens it fully
                    out.append((max(minute, rise), kind, position))
                    continue
            elif sets is not None and minute >= 12 * 60:
                closes = True
                if close_mode == "sunset":
                    minute = sets
                else:
                    minute = max(minute, sets)
            out.append((minute, kind, position))
        if sets is not None and not closes:
            out.append((sets, "close", None))  # no closing time given: the sun alone closes
        return out

    def events(self, entity_id: str, local, workday: bool) -> list[tuple[int, str, float | None]]:
        """Opening and closing events of today as (minute of the day, "open"/"close", position or None for the default).

        From the shutter's schedules; a shutter without a schedule uses the default times of the shutter settings.
        """
        schedules = self.schedules(entity_id)
        if not schedules:
            opening, closing = self.times(entity_id, workday)
            return self._sun_events(entity_id, local, sorted([(m, kind, None) for m, kind in ((_minutes(opening), "open"), (_minutes(closing), "close")) if m is not None], key=lambda e: (e[0], e[1] != "close")))
        events: list[tuple[int, str, float | None]] = []
        yesterday = local - timedelta(days=1)

        def position(schedule: dict[str, Any], key: str) -> float | None:
            value = schedule.get(key)
            return None if value in (None, "") else float(value)

        for schedule in schedules:
            for entry in self.prepared(schedule.get("entries", [])):
                start, end = _minutes(entry.get("start")), _minutes(entry.get("end"))
                if start is None or end is None:
                    continue
                wraps = end <= start  # open over midnight: it closes on the next day
                if self._applies(entry, local, workday):
                    events.append((start, "open", position(schedule, COVER_OPEN_POSITION)))
                    if not wraps:
                        events.append((end, "close", position(schedule, COVER_CLOSE_POSITION)))
                if wraps and self._applies(entry, yesterday, None):
                    events.append((end, "close", position(schedule, COVER_CLOSE_POSITION)))
        return sorted(self._sun_events(entity_id, local, events), key=lambda e: (e[0], e[1] != "close"))

    def _vacation_events(self, entity_id: str, local, events: list[tuple[int, str, float | None]]) -> list[tuple[int, str, float | None]]:
        """In vacation mode the daily times shift by a random number of minutes (the same all day, a different one every day) so
        that it looks less like a timer."""
        jitter = self.cfg(entity_id).get(COVER_VAC_JITTER)
        if not self.m.vacation or jitter in (None, "", 0):
            return events
        limit = int(float(jitter))
        out = []
        for minute, kind, target in events:
            shift = random.Random(f"{entity_id}:{local.date().isoformat()}:{kind}").randint(-limit, limit)
            out.append((max(0, min(1439, minute + shift)), kind, target))
        return sorted(out, key=lambda e: (e[0], e[1] != "close"))

    async def _async_daily(self, entity_id: str, now, position: float) -> bool:
        """Open/close at the scheduled or default times. Returns True if the shutter was moved."""
        if self.cfg(entity_id).get(COVER_DAILY) is False:
            return False
        local = dt_util.as_local(now)
        workday = self.is_workday(local)
        events = self._vacation_events(entity_id, local, self.events(entity_id, local, workday))
        first_open = min((m for m, kind, _ in events if kind == "open"), default=None)
        # today's closing: a close before the first opening is the end of an entry that began yesterday (07:00-02:00 closes at 02:00), not today's
        closing = max((m for m, kind, _ in events if kind == "close" and first_open is not None and m > first_open), default=None)
        st = self._st(entity_id)
        minute_now = local.hour * 60 + local.minute
        past = [e for e in events if e[0] <= minute_now]
        target = None
        at = None
        today_key = local.date().isoformat()
        if past:
            minute, kind, target = past[-1]
            at = f"{minute // 60:02d}:{minute % 60:02d}"  # the time that fired, for the log
            key = f"{today_key}:{kind}:{minute}"
        else:
            kind, key = None, None
        # Every event (day, kind, time) is done once. Changing a time in the plan therefore never repeats an event that
        # already happened today and never skips the new one: closing at 22:07 and then moving it to 22:30 still closes at 22:30.
        done = [k for k in st.get("daily_done", []) if k.startswith(today_key)]
        first_run = "daily_done" not in st
        if first_run:
            st["daily_done"] = [key] if key else []  # first run: just note where we are, do not move anything
            st.pop("daily", None)  # the former single marker
            self.m._save()
        elif kind is not None and key not in done:
            st["daily_done"] = [*done, key]
            st.pop("postponed", None)
            self.m._save()
            if kind == "open":
                st.pop("pending", None)
                if self.cfg(entity_id).get(COVER_VAC_OPEN) and not self.m.vacation:
                    self.m._event(entity_id, "cover_open_skipped_vacation", at=at)  # opens only as a presence simulation
                    return False
                return await self._async_daily_move(entity_id, "open", position, workday, target, at)
            st["pending"], st["pending_pos"], st["pending_at"] = "close", target, at
        # sunset: once per day, only while the closing time has not passed. The day counts as done when the move was made (or
        # there is nothing to do today), not when it was queued: a restart at sunset must not lose it.
        if self.sunset_position(entity_id) is not None and self._sunset_passed(local, entity_id):
            today = local.date().isoformat()
            # a day counts as done only if the move was made or deliberately skipped: a marker from before that (set when the move was only
            # queued, and then lost in a restart) says nothing, so the sunset is looked at again
            if st.get("sunset") != today or (st.get("sunset_made") != today and st.get("sunset_skip") != today):
                if first_run or (closing is not None and minute_now >= closing) or st.get("pending") == "close":
                    st["sunset"] = today  # the closing time takes over, or this is the first look: nothing to move
                    st["sunset_skip"] = today
                    self.m._save()
                    if not first_run:  # say why nothing moves (the log is where the user looks when a shutter did not drive)
                        if closing is not None and minute_now >= closing:
                            self.m._event(entity_id, "cover_sunset_skip_closing", at=f"{closing // 60:02d}:{closing % 60:02d}")
                        else:
                            self.m._event(entity_id, "cover_sunset_skip_pending")
                elif st.get("pending") != "sunset":
                    st["pending"], st["pending_pos"] = "sunset", None
                    self.m._save()
        pending = st.get("pending")
        if pending in ("close", "sunset"):
            if self.contacts_open(entity_id) is not True and self.door_unreachable(entity_id) and st.get("mode") != "vent":
                if not st.get("postponed"):  # we cannot know whether the door is open: wait until the contact answers again
                    st["postponed"] = True
                    self.m._event(entity_id, "cover_postponed")
                return False
            if self.contacts_open(entity_id) is True or st.get("mode") == "vent":
                return await self._async_close_with_open_window(entity_id, position, workday, pending)
            override = st.pop("pending_pos", None)
            fired = st.pop("pending_at", None)
            if pending != "sunset":
                st.pop("pending", None)  # (a sunset stays queued until it is done, see _async_daily_move)
            st.pop("postponed", None)
            return await self._async_daily_move(entity_id, pending, position, workday, override, fired)
        return False

    def sunset_position(self, entity_id: str) -> float | None:
        """Position at sunset of this shutter; None = no sunset action. It is a setting of the shutter itself (a tick and a position).
        Only a shutter that was never saved with the new settings still falls back to the former shared value of its schedule or the general settings."""
        cfg = self.cfg(entity_id)
        if cfg.get(COVER_SUNSET_FOLLOW) is False:
            return None
        own = cfg.get(COVER_SUNSET_POSITION)
        if own not in (None, ""):
            return float(own)
        if cfg.get(COVER_SUNSET_FOLLOW) is True:
            return None  # ticked but no position
        for source in (*self.schedules(entity_id), self.settings()):
            value = source.get(COVER_SUNSET_POSITION)
            if value not in (None, ""):
                return float(value)
        return None

    def _sunset_passed(self, local, entity_id: str | None = None) -> bool:
        """The sun is below the horizon in the afternoon or evening (not before sunrise); with an offset: that many minutes after (before) sunset."""
        offset = self._offset(entity_id, COVER_SUNSET_OFFSET) if entity_id else 0
        if offset:
            at = self.sun_minute(local, "sunset", offset)
            if at is not None:
                return local.hour * 60 + local.minute >= at and local.hour >= 12
        state = self.hass.states.get("sun.sun")
        return state is not None and state.state == "below_horizon" and local.hour >= 12

    def _daily_target(self, kind: str) -> float:
        settings = self.settings()
        if kind == "open":
            return float(settings[COVER_OPEN_POSITION])
        return float(settings[COVER_CLOSE_POSITION])

    def vent_position(self, entity_id: str) -> float | None:
        """The position a shutter takes while its window or door is open: 100 for a shutter that lifts fully when opened, else its ventilation position."""
        cfg = self.cfg(entity_id)
        if cfg.get(COVER_LIFT_ON_OPEN):
            return 100.0
        value = cfg.get(COVER_VENT_POSITION)
        return None if value in (None, "") else float(value)

    async def async_guard(self, entity_id: str) -> None:
        """Lock-out protection (a setting of the shutter, off by default): while a contact of the shutter is open, a shutter that is driven
        down (by hand, a wall switch, another automation) is driven back to where it stood."""
        if not self.cfg(entity_id).get(COVER_LOCKOUT) or self.starting:
            return
        st = self._st(entity_id)
        if self.contacts_open(entity_id) is not True:
            if st.pop("guard_pos", None) is not None:
                self.m._save()
            return
        position = self.position(entity_id)
        if position is None:
            return
        ref = st.get("guard_pos")
        if ref is None or position > ref:
            st["guard_pos"] = position  # the highest position seen while the door is open is the one to keep
            return
        now_ts = dt_util.utcnow().timestamp()
        cmd = st.get("cmd")
        if cmd is not None and cmd < ref - _TOLERANCE and (now_ts - st.get("cmd_ts", 0) <= _SETTLE or abs(position - cmd) <= _TOLERANCE):
            st["guard_pos"] = cmd  # our own move down (the closing to the ventilation position): that is where it stays, not a lock-out
            return
        if position < ref - _TOLERANCE and now_ts - st.get("guard_ts", 0) > 20:
            st["guard_ts"] = now_ts
            self._cancel(entity_id)
            await self._move(entity_id, ref, "cover_lockout_guard", previous=round(position))

    async def _async_close_with_open_window(self, entity_id: str, position: float, workday: bool, kind: str = "close") -> bool:
        """Closing (daily time or sunset) while the window is open (e.g. tilted): only down to the ventilation position,
        the rest follows once the window is closed. Without a ventilation position the closing just waits."""
        st = self._st(entity_id)
        vent = self.vent_position(entity_id)
        if vent is None:
            if not st.get("postponed"):
                st["postponed"] = True
                self.m._event(entity_id, "cover_postponed")
            return False
        if st.get("mode") != "vent":
            lowest = max(float(vent), self._target_of(entity_id, kind))  # never lower than wanted, never lower than the vent position
            if position <= lowest + 1:
                return False  # already as low as the ventilation position allows
            st["vent_prev"], st["vent_from"], st["mode"] = position, None, "vent"  # the end of the ventilation finishes the closing
            await self._move(entity_id, lowest, "cover_daily_vent", daytype="workday" if workday else "free", at=st.get("pending_at") or "–")
            return True
        return False

    def _target_of(self, entity_id: str, kind: str) -> float:
        st = self._st(entity_id)
        if kind == "sunset":
            return self.sunset_position(entity_id) or 0.0
        if kind == "close" and st.get("pending") == "close" and st.get("pending_pos") is not None:
            return float(st["pending_pos"])  # the closing position of the schedule that is closing
        return self._daily_target(kind)

    async def _async_daily_move(self, entity_id: str, kind: str, position: float, workday: bool, override: float | None = None, at: str | None = None) -> bool:
        target = float(override) if override is not None else self._target_of(entity_id, kind)
        st = self._st(entity_id)
        for key in ("mode", "tv", "shade_prev", "vent_prev", "vent_from", "manual_until"):
            st.pop(key, None)  # the daily time wins over shading and a manual pause
        self._cancel(entity_id)
        self._want.pop(entity_id, None)
        if (kind == "open" and position >= target - 1) or (kind != "open" and position <= target + 1):
            self._sunset_done(st, kind)
            self.m._save()
            return False  # already there (a sunset never opens a shutter)
        event = "cover_sunset" if kind == "sunset" else f"cover_daily_{kind}"
        await self._move(entity_id, target, event, daytype="workday" if workday else "free", at=at or "–")
        self._sunset_done(st, kind)
        return True

    @staticmethod
    def _sunset_done(st: dict[str, Any], kind: str) -> None:
        """The sunset move of today is made: it is not queued again (also not after a restart)."""
        if kind == "sunset":
            st.pop("pending", None)
            st["sunset"] = st["sunset_made"] = dt_util.as_local(dt_util.utcnow()).date().isoformat()

    # ------------------------------------------------------------- settings
    def ids(self) -> list[str]:
        return list(self.m.options.get(CONF_COVERS, {}))

    def cfg(self, entity_id: str) -> dict[str, Any]:
        return {**DEFAULT_COVER, **self.m.options.get(CONF_COVERS, {}).get(entity_id, {})}

    def settings(self) -> dict[str, Any]:
        return {**DEFAULT_COVER_SETTINGS, **self.m.options.get(CONF_COVER_SETTINGS, {})}

    def _st(self, entity_id: str) -> dict[str, Any]:
        return self.m._data.setdefault("covers", {}).setdefault(entity_id, {})

    def watched(self) -> list[str]:
        """Entities whose changes matter: the shutters' contacts and the sun."""
        out: list[str] = []
        for entity_id in self.ids():
            out += self.contacts(entity_id)
        return out

    # ----------------------------------------------------------------- state
    def area(self, entity_id: str) -> str | None:
        entry = er.async_get(self.hass).async_get(entity_id)
        return self.m._area_of(entry) if entry else None

    def contacts(self, entity_id: str) -> list[str]:
        if self.cfg(entity_id).get(COVER_NO_CONTACTS):
            return []  # e.g. one window of a row has no contact: the others of the room are not this shutter's business
        own = self.cfg(entity_id).get(COVER_CONTACTS)
        if own:
            return list(own)
        area = self.area(entity_id)
        return list(self.m._area_contacts.get(area, [])) if area else []

    def contacts_open(self, entity_id: str) -> bool | None:
        known = False
        for sensor in self.contacts(entity_id):
            is_open = contact_open(self.hass.states.get(sensor), self.m.tilt_threshold())
            if is_open is None:
                continue
            known = True
            if is_open:
                return True
        return False if known else None

    def door_unreachable(self, entity_id: str) -> bool:
        """A door contact of this shutter that does not answer: nobody knows whether the door is open, so the shutter
        must not close in front of it (a window may just as well wait: it is the door that can be open to the terrace)."""
        for sensor in self.contacts(entity_id):
            state = self.hass.states.get(sensor)
            if contact_open(state, self.m.tilt_threshold()) is not None:
                continue
            klass = (state.attributes.get("device_class") if state is not None else None) or ""
            if not klass:
                entry = er.async_get(self.hass).async_get(sensor)
                klass = (entry.device_class or entry.original_device_class or "") if entry else ""
            if klass in ("door", "garage_door", "opening"):
                return True
        return False

    def position(self, entity_id: str) -> float | None:
        """0 = closed .. 100 = open; None if unknown."""
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return None
        value = state.attributes.get("current_position")
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            return float(value)
        return {"open": 100.0, "closed": 0.0}.get(state.state)

    def log_position(self, entity_id: str) -> None:
        """Write every position a shutter comes to rest at to the log, whoever moved it (automation, wall switch, app)."""
        if self._moving(entity_id):
            return  # still on its way: the position keeps changing
        position = self.position(entity_id)
        if position is None:
            return
        position = round(position)
        previous = self._logged.get(entity_id)
        self._logged[entity_id] = position
        if previous is not None and previous != position:
            self.m._event(entity_id, "cover_position", position=position, previous=round(previous))

    def _moving(self, entity_id: str) -> bool:
        state = self.hass.states.get(entity_id)
        return state is not None and state.state in _MOVING

    def sun(self) -> tuple[float, float] | None:
        """(elevation, azimuth) of the sun."""
        state = self.hass.states.get("sun.sun")
        if state is None:
            return None
        try:
            return float(state.attributes["elevation"]), float(state.attributes["azimuth"])
        except (KeyError, TypeError, ValueError):
            return None

    def sun_hits(self, entity_id: str) -> bool:
        """Is the sun high enough and in front of the window (by position only)?"""
        cfg = self.cfg(entity_id)
        if cfg.get(COVER_AZIMUTH) in (None, ""):
            return False
        sun = self.sun()
        if sun is None:
            return False
        elevation, azimuth = sun
        if elevation < float(cfg[COVER_MIN_ELEVATION]):
            return False
        left, right = self.sides(entity_id)
        # where the sun is relative to the window direction: negative = to the left (counterclockwise), positive = to the right
        offset = (azimuth - float(cfg[COVER_AZIMUTH]) + 540) % 360 - 180
        return -left <= offset <= right

    def tv_shading(self, entity_id: str) -> bool:
        """TV shading: the sun is in the shutter's own TV azimuth range (independent of the window) and the TV is on."""
        cfg = self.cfg(entity_id)
        if not cfg.get(COVER_TV_ENTITY) or any(cfg.get(k) in (None, "") for k in (COVER_TV_FROM, COVER_TV_TO, COVER_TV_POSITION)):
            return False
        sun = self.sun()
        if sun is None or sun[0] < float(cfg[COVER_MIN_ELEVATION]):
            return False
        start, end = float(cfg[COVER_TV_FROM]) % 360, float(cfg[COVER_TV_TO]) % 360
        azimuth = sun[1] % 360
        full_circle = float(cfg[COVER_TV_TO]) - float(cfg[COVER_TV_FROM]) >= 360
        if not full_circle and not (start <= azimuth <= end if start <= end else azimuth >= start or azimuth <= end):
            return False
        state = self.hass.states.get(cfg[COVER_TV_ENTITY])
        if state is None or state.state in _UNKNOWN:
            return False
        domain = cfg[COVER_TV_ENTITY].split(".")[0]
        if domain == "media_player":
            return state.state not in ("off", "standby")
        if domain == "sensor":
            try:
                return float(state.state) >= float(20 if cfg.get(COVER_TV_POWER) in (None, "") else cfg[COVER_TV_POWER])
            except ValueError:
                return False
        return state.state == "on"

    def sides(self, entity_id: str) -> tuple[float, float]:
        """Degrees the sun may be left and right of the window direction (a single old value counts for both)."""
        cfg = self.cfg(entity_id)

        def side(key: str) -> float:
            value = cfg.get(key)
            if value in (None, ""):
                result = float(cfg[COVER_RANGE])
                return 89.99 if result == 90.0 else result  # the whole half in front of the window; a sun exactly at 90 degrees only grazes it
            return float(value)

        return side(COVER_LEFT), side(COVER_RIGHT)

    def outdoor_temperature(self) -> float | None:
        """Outdoor temperature from the configured temperature sensor or weather entity; None if unknown or not configured."""
        entity = self.settings().get(COVER_OUTDOOR_SENSOR)
        state = self.hass.states.get(entity) if entity else None
        if state is None or state.state in _UNKNOWN:
            return None
        value = state.attributes.get("temperature") if entity.startswith("weather.") else state.state
        try:
            return float(value)
        except (TypeError, ValueError):
            return None

    def shade_conditions(self, entity_id: str) -> bool:
        """Brightness and outdoor temperature: they decide whether to start shading, not whether to keep it."""
        lux_sensor = self.settings().get(COVER_LUX_SENSOR)
        if lux_sensor:
            lux = self.hass.states.get(lux_sensor)
            try:
                if lux is not None and lux.state not in _UNKNOWN and float(lux.state) < float(self.settings()[COVER_LUX_THRESHOLD]):
                    return False
            except ValueError:
                pass  # no usable reading: ignore the brightness
        outdoor = self.outdoor_temperature()
        if outdoor is not None and outdoor < float(self.settings()[COVER_OUTDOOR_MIN]):
            return self._forecast_allows(outdoor)  # too cold outside: the sun is welcome (free heat), unless a hot day is forecast
        return True

    def _forecast_allows(self, outdoor: float) -> bool:
        """Early shading on a day that will get hot: from the set time, with the set outdoor temperature, when today's forecast high is above the limit."""
        cfg = self.settings()
        limit = cfg.get(COVER_FORECAST_HIGH)
        if limit in (None, "") or self._forecast_high is None:
            return False
        local = dt_util.as_local(self._now or dt_util.utcnow())
        start = _minutes(cfg.get(COVER_FORECAST_FROM) or "10:00")
        floor = cfg.get(COVER_FORECAST_OUTDOOR)
        return (start is not None and local.hour * 60 + local.minute >= start and outdoor >= float(18 if floor in (None, "") else floor)
                and self._forecast_high > float(limit))

    async def _async_refresh_forecast(self, now) -> None:
        """Today's forecast high from the weather entity (asked at most every 30 minutes, only when the early shading is set)."""
        if self.settings().get(COVER_FORECAST_HIGH) in (None, ""):
            self._forecast_high = None
            return
        if self._forecast_asked is not None and (now - self._forecast_asked).total_seconds() < 1800:
            return
        self._forecast_asked = now
        entity = self.settings().get(COVER_FORECAST_WEATHER) or self.m.options.get(CONF_WEATHER) or (self.settings().get(COVER_OUTDOOR_SENSOR) if str(self.settings().get(COVER_OUTDOOR_SENSOR) or "").startswith("weather.") else None)
        self._forecast_high = None
        if not entity:
            return
        try:
            result = await self.hass.services.async_call("weather", "get_forecasts", {"entity_id": entity, "type": "daily"}, blocking=True, return_response=True)
        except Exception:  # noqa: BLE001 - a weather integration without a daily forecast simply means no early shading
            return
        today = dt_util.as_local(now).date().isoformat()
        for day in ((result or {}).get(entity) or {}).get("forecast") or []:
            parsed = dt_util.parse_datetime(str(day.get("datetime", "")))
            key = (dt_util.as_local(parsed) if parsed is not None and parsed.tzinfo else parsed).date().isoformat() if parsed is not None else str(day.get("datetime", ""))[:10]
            if key == today and isinstance(day.get("temperature"), (int, float)):
                self._forecast_high = float(day["temperature"])
                return

    # ------------------------------------------------------------- commands
    async def _move(self, entity_id: str, position: float, kind: str, **data: Any) -> None:
        """Send the shutter to a position (or open/close it if it cannot do positions)."""
        state = self.hass.states.get(entity_id)
        if state is None:
            return
        position = max(0, min(100, round(position)))
        st = self._st(entity_id)
        features = state.attributes.get("supported_features") or 0
        if features & CoverEntityFeature.SET_POSITION:
            service, payload = "set_cover_position", {"entity_id": entity_id, "position": position}
        elif position <= 0:
            service, payload = "close_cover", {"entity_id": entity_id}
        elif position >= 100:
            service, payload = "open_cover", {"entity_id": entity_id}
        else:
            self.m._event(entity_id, kind, position=position, **data)
            return  # cannot stop halfway: nothing is sent, so nothing is remembered as our command either
        st["cmd"], st["cmd_ts"] = float(position), (self._now or dt_util.utcnow()).timestamp()
        self.m._save()
        self.m._event(entity_id, kind, position=position, **data)
        try:
            await self.hass.services.async_call("cover", service, payload, blocking=True)
        except Exception as err:  # noqa: BLE001 - a failing shutter must not stop the others
            self.m._event(entity_id, "error", service=f"cover.{service}", error=str(err))

    # ------------------------------------------------------------ start-up protection
    @property
    def starting(self) -> bool:
        return self._grace is not None

    def begin_grace(self) -> None:
        """After a restart contacts and shutters often report stale or default values for a moment ("closed", "open", 0 %).
        During this time a ventilation position is neither ended nor a different position taken for a manual move;
        afterwards everything is looked at again with the settled values."""
        if self._grace:
            self._grace()

        async def _done(_now) -> None:
            self._grace = None
            await self.async_contacts_changed()

        self._grace = async_call_later(self.hass, _START_GRACE, _done)

    # ------------------------------------------------------------ ventilation
    async def async_contacts_changed(self) -> None:
        for entity_id in self.ids():
            await self._async_vent(entity_id)

    async def _async_vent(self, entity_id: str) -> None:
        vent = self.vent_position(entity_id)
        st = self._st(entity_id)
        is_open = self.contacts_open(entity_id)
        if is_open is True:
            self._cancel(entity_id)
            if self.cfg(entity_id).get(COVER_LOCKOUT) and st.get("guard_pos") is None and (here := self.position(entity_id)) is not None:
                st["guard_pos"] = here  # where it stood when the door was opened
            if st.get("mode") == "vent" or vent is None:
                return
            position = self.position(entity_id)
            if position is not None and position < float(vent) - 1:
                st["vent_prev"], st["vent_from"] = position, st.get("mode")
                st["mode"] = "vent"
                await self._move(entity_id, float(vent), "cover_vent", previous=round(position))
        elif is_open is False and st.get("mode") == "vent" and not self.starting:  # (re-checked when the start-up protection ends)
            self._cancel(entity_id)

            async def _restore(_now) -> None:
                self._timers.pop(entity_id, None)
                if self.starting or self.contacts_open(entity_id) is True:
                    return
                await self._async_end_vent(entity_id)

            self._timers[entity_id] = async_call_later(self.hass, _VENT_RESTORE_DELAY, _restore)

    async def _async_end_vent(self, entity_id: str) -> None:
        st = self._st(entity_id)
        if st.get("mode") != "vent":
            return
        if st.get("pending") in ("close", "sunset"):  # the closing was waiting for this window: finish it now
            if self.door_unreachable(entity_id):
                return  # the door contact does not answer: stay in the ventilation position until it does
            position = self.position(entity_id)
            if position is None:
                return  # the position is not known (after a restart): the closing stays queued
            kind, override = st["pending"], st.get("pending_pos")
            for key in ("mode", "vent_prev", "vent_from", "pending_pos", "postponed") + (() if kind == "sunset" else ("pending",)):
                st.pop(key, None)
            await self._async_daily_move(entity_id, kind, position, self.is_workday(dt_util.now()), override)
            return
        previous = st.pop("vent_prev", None)
        st["mode"] = st.pop("vent_from", None)
        position = self.position(entity_id)
        # only take it back if it is still where we put it (otherwise somebody moved it meanwhile)
        if previous is not None and position is not None and abs(position - float(position if st.get("cmd") is None else st["cmd"])) <= _TOLERANCE:
            await self._move(entity_id, previous, "cover_vent_end")
        else:
            st["cmd"] = None
            self.m._save()

    def _cancel(self, entity_id: str) -> None:
        if cancel := self._timers.pop(entity_id, None):
            cancel()

    def stop(self) -> None:
        if self._grace:
            self._grace()
            self._grace = None
        for cancel in self._timers.values():
            cancel()
        self._timers.clear()

    # ---------------------------------------------------------------- shading
    async def async_evaluate(self, now=None) -> None:
        """Called every minute: manual moves, shading and un-shading."""
        now = now or dt_util.utcnow()
        self._now = self._last_eval = now
        try:
            await self._async_refresh_forecast(now)
            for entity_id in self.ids():
                try:
                    await self._async_evaluate_one(entity_id, now)
                except Exception:  # noqa: BLE001 - one broken shutter must not stop the others
                    _LOGGER.exception("Evaluating %s failed", entity_id)
        finally:
            self._now = None

    async def _async_evaluate_one(self, entity_id: str, now) -> None:
        now_ts = now.timestamp()
        st = self._st(entity_id)
        position = self.position(entity_id)
        if position is None or self._moving(entity_id):
            return
        cmd = st.get("cmd")
        # right after a restart the shutter may still report a stale position: no manual-move detection until it settled
        if not self.starting and cmd is not None and now_ts - st.get("cmd_ts", 0) > _SETTLE and abs(position - cmd) > _TOLERANCE:
            pause = int(self.settings()[COVER_MANUAL_PAUSE])
            for key in ("mode", "tv", "cmd", "shade_prev", "vent_prev", "vent_from"):
                st.pop(key, None)
            st["manual_until"] = now_ts + pause * 60
            self._cancel(entity_id)
            self.m._save()
            self.m._event(entity_id, "cover_manual", position=round(position), minutes=pause)
            return
        if await self._async_daily(entity_id, now, position):
            return
        if now_ts < st.get("manual_until", 0) or st.get("mode") == "vent":
            self._want.pop(entity_id, None)  # the delays start afresh when the shutter is free again, not from a moment long ago
            return
        if self.contacts_open(entity_id) is True:
            self._want.pop(entity_id, None)
            return  # never move a shutter in front of an open window or door
        # Once per day: shading starts when the sun hits the window (and it is bright and warm enough) and ends when the
        # sun has moved on. Clouds or a cooling room do not matter in between, and it does not start again that day.
        today = dt_util.as_local(now).date().isoformat()
        tv = self.tv_shading(entity_id)
        if st.get("mode") == "shaded":
            wanted = tv if st.get("tv") else self.sun_hits(entity_id) or tv
        else:
            wanted = (self.sun_hits(entity_id) and self.shade_conditions(entity_id) and st.get("shaded_on") != today) or tv
        last, since = self._want.get(entity_id, (wanted, now_ts))  # the conditions have to hold for a while first
        if wanted != last:
            since = now_ts
        self._want[entity_id] = (wanted, since)
        settings = self.settings()
        if st.get("mode") != "shaded":
            cfg = self.cfg(entity_id)
            normal = self.sun_hits(entity_id) and self.shade_conditions(entity_id) and st.get("shaded_on") != today
            shade = float(cfg[COVER_SHADE_POSITION]) if normal else float(cfg[COVER_TV_POSITION]) if tv else float(cfg[COVER_SHADE_POSITION])
            if normal and tv:
                shade = min(shade, float(cfg[COVER_TV_POSITION]))  # both: the more closed one
            if wanted and now_ts - since >= int(settings[COVER_SHADE_DELAY]) * 60 and position > shade + 1 and not self.door_unreachable(entity_id):
                st["shade_prev"], st["mode"] = position, "shaded"
                if normal:
                    st["shaded_on"] = today
                else:
                    st["tv"] = True  # the TV: it follows the TV only, and may start again that day
                await self._move(entity_id, shade, "cover_shade", previous=round(position))
        elif not wanted and now_ts - since >= int(settings[COVER_OPEN_DELAY]) * 60:
            previous = st.pop("shade_prev", 100.0)
            st["mode"] = None
            st.pop("tv", None)
            await self._move(entity_id, previous, "cover_unshade")

    def status(self) -> dict[str, list[str]]:
        """The shutters under control by state: closed (position 0) or open (anything above); unknown ones are left out."""
        status: dict[str, list[str]] = {"open": [], "closed": []}
        for entity_id in self.ids():
            position = self.position(entity_id)
            if position is None:
                continue
            status["closed" if position <= 0 else "open"].append(entity_id)
        return status

    # --------------------------------------------------------------- snapshot
    def snapshot(self) -> list[dict[str, Any]]:
        now_ts = (self._last_eval or dt_util.utcnow()).timestamp()
        workday = self.is_workday(dt_util.now())
        out = []
        for entity_id in self.ids():
            st = self._st(entity_id)
            mode = st.get("mode") or ("manual" if now_ts < st.get("manual_until", 0) else "")
            cfg = self.cfg(entity_id)
            events = self.events(entity_id, dt_util.now(), workday)
            # every opening and closing time of today (two schedules or entries may both act on one shutter)
            opening = " / ".join(dict.fromkeys(f"{m // 60:02d}:{m % 60:02d}" for m, kind, _ in events if kind == "open")) or None
            closing = " / ".join(dict.fromkeys(f"{m // 60:02d}:{m % 60:02d}" for m, kind, _ in events if kind == "close")) or None
            daily = cfg.get(COVER_DAILY) is not False
            out.append(
                {
                    "entity_id": entity_id,
                    "sunset_position": self.sunset_position(entity_id) if daily else None,
                    "daily": daily,
                    "open_at": opening if daily else None,
                    "close_at": closing if daily else None,
                    "position": self.position(entity_id),
                    "mode": mode,
                    "area": self.area(entity_id),
                    "shading": cfg.get(COVER_AZIMUTH) not in (None, ""),
                    "vent": cfg.get(COVER_VENT_POSITION) not in (None, ""),
                    "manual_until": st.get("manual_until") if mode == "manual" else None,
                }
            )
        return out
