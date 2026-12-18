"""Sanity checks that don't need a Home Assistant install."""
import json
from pathlib import Path

ROOT = Path(__file__).parent.parent / "custom_components" / "climate_assistant"


def test_manifest_version_matches_const():
    manifest = json.loads((ROOT / "manifest.json").read_text())
    assert f'VERSION = "{manifest["version"]}"' in (ROOT / "const.py").read_text()


def test_translations_same_keys():
    de = json.loads((ROOT / "translations" / "de.json").read_text())
    en = json.loads((ROOT / "translations" / "en.json").read_text())
    assert de.keys() == en.keys()


def test_changelog_has_current_version():
    manifest = json.loads((ROOT / "manifest.json").read_text())
    changelog = (ROOT.parent.parent / "CHANGELOG.md").read_text()
    assert f"## [{manifest['version'].split('-')[0]}]" in changelog  # a beta (0.58.0-beta.1) is described by the section of its stable version
