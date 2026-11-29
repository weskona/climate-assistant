"""The logo files: brand images for Home Assistant and the vector files the README points to."""
import re
import struct
from pathlib import Path

ROOT = Path(__file__).parent.parent
BRAND = ROOT / "custom_components" / "climate_assistant" / "brand"


def _png(path: Path) -> tuple[int, int, int]:
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", path.name
    width, height = struct.unpack(">II", data[16:24])
    return width, height, data[25]  # colour type 6 = RGBA


def test_icon_is_square_with_transparency():
    for name, size in (("icon.png", 256), ("icon@2x.png", 512)):
        width, height, colour = _png(BRAND / name)
        assert (width, height) == (size, size), name
        assert colour == 6, f"{name} needs an alpha channel"


def test_logos_have_the_allowed_height_for_one_and_two_times():
    for prefix in ("", "dark_"):
        width, height, colour = _png(BRAND / f"{prefix}logo.png")
        assert 128 <= min(width, height) <= 256 and width > height and colour == 6
        width2, height2, _ = _png(BRAND / f"{prefix}logo@2x.png")
        assert 256 <= min(width2, height2) <= 512
        assert height2 == 2 * height and abs(width2 - 2 * width) <= 1  # same picture at twice the size


def test_readme_logo_files_exist():
    for readme in ("README.md", "README.de.md"):
        for name in re.findall(r"/main/(docs/[\w.-]+\.svg)", (ROOT / readme).read_text()):
            assert (ROOT / name).exists(), f"{readme} refers to the missing {name}"


def test_vector_logos_are_self_contained():
    for name in ("icon.svg", "logo-light.svg", "logo-dark.svg"):
        svg = (ROOT / "docs" / name).read_text()
        assert svg.lstrip().startswith("<svg") and "<text" not in svg and "font-family" not in svg, name  # outlines, no font needed
