#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Documentation integrity check.

Verifies that the docs a buyer receives are internally consistent:

  * every relative link resolves
  * every page is reachable from the mkdocs nav
  * no page is empty or a stub
  * code fences are balanced (an unclosed fence silently eats half a page)
  * no placeholder text survives ("TODO", "coming soon", "lorem")

    python3 tools/check_docs.py
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs" / "docs"
MKDOCS = ROOT / "docs" / "mkdocs.yml"

errors = []
warnings = []


def nav_entries():
    if not MKDOCS.is_file():
        errors.append("docs/mkdocs.yml is missing")
        return []
    text = MKDOCS.read_text(encoding="utf-8")
    return re.findall(r":\s+([A-Za-z0-9_\-/]+\.md)\s*$", text, re.M)


def main() -> int:
    pages = sorted(DOCS.rglob("*.md"))
    if not pages:
        print("no pages found under docs/docs")
        return 1

    nav = nav_entries()
    on_disk = {str(p.relative_to(DOCS)) for p in pages}

    # nav -> disk
    for n in nav:
        if not (DOCS / n).is_file():
            errors.append(f"nav entry points at a missing page: {n}")

    # disk -> nav
    for orphan in sorted(on_disk - set(nav)):
        warnings.append(f"page not in nav (unreachable in the site): {orphan}")

    for page in pages:
        rel = page.relative_to(DOCS)
        text = page.read_text(encoding="utf-8", errors="ignore")

        if len(text.strip()) < 400:
            errors.append(f"{rel}: stub page ({len(text.strip())} chars)")

        if text.count("```") % 2:
            errors.append(f"{rel}: unbalanced code fence — part of the page will not render")

        if text.count("```") // 2 == 0 and "recipes" in rel.parts and rel.name != "index.md":
            warnings.append(f"{rel}: recipe has no code sample")

        for placeholder in ("TODO", "coming soon", "Lorem ipsum", "TBD"):
            if placeholder.lower() in text.lower():
                errors.append(f"{rel}: placeholder text '{placeholder}' left in")

        # relative links
        for m in re.finditer(r"\]\((?!https?:|mailto:|#)([^)]+\.md)(#[^)]*)?\)", text):
            target = (page.parent / m.group(1)).resolve()
            if not target.is_file():
                errors.append(f"{rel}: broken link -> {m.group(1)}")

        # headings should start at h1 and not skip levels
        heads = re.findall(r"^(#{1,6})\s", text, re.M)
        if not heads:
            errors.append(f"{rel}: no headings")
        elif heads[0] != "#":
            warnings.append(f"{rel}: does not start with a level-1 heading")

        # untranslated leftovers in an English doc set
        latin = len(re.findall(r"[A-Za-z]", text))
        arabic = len(re.findall(r"[\u0600-\u06FF]", text))
        if arabic > latin:
            errors.append(f"{rel}: mostly non-English (Fab documentation must be English)")

    print(f"pages: {len(pages)}   nav entries: {len(nav)}")
    for w in warnings:
        print(f"  ! {w}")
    for e in errors:
        print(f"  x {e}")

    if errors:
        print(f"\nFAILED — {len(errors)} error(s), {len(warnings)} warning(s)")
        return 1

    print(f"\nOK — {len(pages)} pages, all links and nav entries resolve, no stubs")
    return 0


if __name__ == "__main__":
    sys.exit(main())
