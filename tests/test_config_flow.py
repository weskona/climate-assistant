"""The setup flow offers the settings of a pre-rename installation."""
from types import SimpleNamespace

from custom_components.climate_assistant.config_flow import _to_options, legacy_options


def _hass(entries):
    return SimpleNamespace(config_entries=SimpleNamespace(async_entries=lambda domain: entries if domain == "heat_assistant" else []))


def test_legacy_options_found():
    old = SimpleNamespace(options={"entities": ["climate.a"], "devices": {"climate.a": {"temp_sensor": "sensor.t"}}, "schedules": [{"id": "x"}]})
    assert legacy_options(_hass([old]))["devices"]["climate.a"]["temp_sensor"] == "sensor.t"


def test_no_legacy_entry():
    assert legacy_options(_hass([])) is None


def test_options_carry_devices_and_schedules_over():
    legacy = {"entities": ["climate.a"], "devices": {"climate.a": {}}, "schedules": [{"id": "x"}], "plan": {"target": 22}}
    options = _to_options({"entities": ["climate.a", "climate.b"], "comfort": 21, "eco": 18, "away": 16}, legacy)
    assert options["entities"] == ["climate.a", "climate.b"]
    assert options["schedules"] == [{"id": "x"}] and options["plan"] == {"target": 22}
    assert options["profiles"]["eco"] == 18.0
