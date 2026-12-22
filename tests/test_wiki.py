"""The wiki pages in docs/wiki: every English page has a German one, and every link between pages leads somewhere."""
from __future__ import annotations

import re
from pathlib import Path

WIKI = Path(__file__).parent.parent / "docs" / "wiki"
PAGES = {p.stem for p in WIKI.glob("*.md")}


def test_every_page_has_both_languages():
    english = {p for p in PAGES if not p.endswith("-de") and not p.startswith("_")}
    assert "Home" in english
    for page in english:
        assert f"{page}-de" in PAGES, f"{page} has no German page"
    for page in {p for p in PAGES if p.endswith("-de")}:
        assert page[:-3] in PAGES, f"{page} has no English page"


def test_links_between_pages_resolve_and_the_sidebar_lists_every_page():
    sidebar = (WIKI / "_Sidebar.md").read_text()
    for page in PAGES - {"_Sidebar"}:
        text = (WIKI / f"{page}.md").read_text()
        assert text.strip().startswith("# "), f"{page} has no title"
        for target in re.findall(r"\]\(([A-Za-z0-9_-]+)\)", text):
            assert target in PAGES, f"{page} links to the missing page {target}"
        if not page.endswith("-de") and page != "Home":
            assert f"]({page})" in sidebar and f"]({page}-de)" in sidebar, f"{page} is missing in the sidebar"
