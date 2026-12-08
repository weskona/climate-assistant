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


async def test_one_thermostat_is_enough_to_set_up(hass):
    from homeassistant.data_entry_flow import FlowResultType

    from custom_components.climate_assistant.config_flow import ClimateAssistantConfigFlow

    flow = ClimateAssistantConfigFlow()
    flow.hass, flow.handler, flow.context = hass, "climate_assistant", {"source": "user"}
    form = await flow.async_step_user()
    assert form["type"] == FlowResultType.FORM and list(form["data_schema"].schema) == ["entities"]  # one field, nothing else
    assert form["description_placeholders"]["panel"] == "/climate-assistant"
    empty = await flow.async_step_user({"entities": []})
    assert empty["errors"] == {"entities": "no_device"}
    done = await flow.async_step_user({"entities": ["climate.trv"]})
    assert done["type"] == FlowResultType.CREATE_ENTRY
    assert done["options"]["entities"] == ["climate.trv"] and done["options"]["profiles"] == {"comfort": 21.0, "eco": 18.0, "away": 16.0}


def test_options_keep_the_profiles_when_only_the_devices_change():
    existing = {"entities": ["climate.a"], "profiles": {"comfort": 22.0, "eco": 17.0, "away": 15.0}, "schedules": [{"id": "x"}]}
    options = _to_options({"entities": ["climate.a", "climate.b"]}, existing)
    assert options["profiles"] == {"comfort": 22.0, "eco": 17.0, "away": 15.0} and options["schedules"] == [{"id": "x"}]


async def test_options_flow_needs_a_thermostat_and_keeps_the_rest(hass):
    from types import SimpleNamespace

    from homeassistant.data_entry_flow import FlowResultType

    from custom_components.climate_assistant.config_flow import ClimateAssistantConfigFlow, ClimateAssistantOptionsFlow

    entry = SimpleNamespace(options={"entities": ["climate.a"], "profiles": {"comfort": 22.0, "eco": 17.0, "away": 15.0}, "schedules": [{"id": "x"}]})
    assert isinstance(ClimateAssistantConfigFlow.async_get_options_flow(entry), ClimateAssistantOptionsFlow)
    flow = ClimateAssistantOptionsFlow()
    flow.hass = hass
    flow.__class__.config_entry = property(lambda self: entry)  # the flow reads the entry it belongs to
    try:
        form = await flow.async_step_init()
        assert form["type"] == FlowResultType.FORM
        assert (await flow.async_step_init({"entities": []}))["errors"] == {"entities": "no_device"}
        flow.handler = "entry"
        done = await flow.async_step_init({"entities": ["climate.a", "climate.b"]})
        assert done["type"] == FlowResultType.CREATE_ENTRY
        assert done["data"]["entities"] == ["climate.a", "climate.b"] and done["data"]["schedules"] == [{"id": "x"}]
    finally:
        del flow.__class__.config_entry
