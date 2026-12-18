"""The panel's translation table must not contain duplicate keys (a later one silently wins)."""
import re
from pathlib import Path

PANEL = Path(__file__).parent.parent / "custom_components" / "climate_assistant" / "frontend" / "panel" / "i18n.js"


FRONTEND = PANEL.parent.parent  # (the frontend folder)


def _all_source() -> str:
    """The panel file and its parts."""
    return "\n".join(f.read_text() for f in [FRONTEND / "climate-assistant-panel.js", *sorted((FRONTEND / "panel").glob("*.js"))])


def _top_level_keys(lang: str) -> list[str]:
    src = PANEL.read_text()
    start = src.index(f"\n  {lang}: {{")
    end = src.index("\n  },", start)
    block = src[start:end]
    block = re.sub(r"cat: \{.*?\},\n", "", block, flags=re.S)  # nested tables
    block = re.sub(r"logt: \{.*?\n    \},\n", "", block, flags=re.S)
    block = re.sub(r"\"(?:[^\"\\]|\\.)*\"", '""', block)  # drop string contents so words inside texts are not keys
    keys = re.findall(r"(?:^|[\s,{])([A-Za-z_]+):", block)
    return [k for k in keys if k not in (lang, "cat", "logt")]  # the language marker and nested tables


def test_no_duplicate_keys():
    for lang in ("de", "en"):
        keys = _top_level_keys(lang)
        assert len(keys) > 100
        assert [k for k in set(keys) if keys.count(k) > 1] == [], lang


def test_german_and_english_have_the_same_keys():
    assert set(_top_level_keys("de")) == set(_top_level_keys("en"))


def test_the_panel_does_not_rebuild_its_buttons_on_every_state_change():
    """Home Assistant sets `hass` on every state change; swapping the buttons under the mouse loses clicks (found with a busy house)."""
    src = _all_source()
    assert "_renderTimer" in src and "_setHtml(R.querySelector(\".bar\")" in src and "this._setHtml(grid," in src
    assert "R.querySelector(\".bar\").innerHTML = list.length" not in src  # the main bar must not be written unconditionally


def test_saving_keeps_the_kind_of_every_schedule():
    """An air conditioner schedule used to come back as a heating schedule after "Save": the kind must be sent as it is."""
    source = _all_source()
    assert '["cover", "ac"].includes(sc.kind) ? sc.kind : "heating"' in source
