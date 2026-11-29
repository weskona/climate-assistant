"""Window and door contacts: binary sensors, or sensors that report a tilt angle (0 = closed, e.g. 10 = tilted)."""

from __future__ import annotations

import re
from typing import Any

_OPEN = ("on", "open", "opened", "tilted", "tilt", "true", "kipp", "gekippt", "offen")
_CLOSED = ("off", "closed", "close", "false", "zu", "geschlossen")
_UNKNOWN = ("unknown", "unavailable", "", None)
# names of angle sensors
_TILT_NAME = re.compile(r"tilt|neigung|kipp|winkel", re.IGNORECASE)


def contact_open(state: Any, threshold: float = 0.0) -> bool | None:
    """True if the contact is open or tilted, False if closed, None if unknown.

    Binary sensors: on = open. Other sensors: a number above the threshold (default 0) is open or tilted, or one of the
    words "open"/"tilted"/"closed"...
    """
    if state is None or state.state in _UNKNOWN:
        return None
    value = str(state.state).strip().lower()
    if value in _OPEN:
        return True
    if value in _CLOSED:
        return False
    try:
        return float(value) > threshold
    except ValueError:
        return None


def is_tilt_sensor(domain: str, text: str, unit: str | None) -> bool:
    """Does a (non-binary) entity look like the tilt angle of a window: in degrees, or named like a tilt sensor?

    Only meaningful for entities of a device that has a window/door contact (see ClimateManager._rebuild_areas): a tilt
    sensor without such a device is not a window contact.
    """
    if domain not in ("sensor", "number"):
        return False
    return unit == "°" or bool(_TILT_NAME.search(text))
