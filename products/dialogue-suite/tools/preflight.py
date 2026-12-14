#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fab submission preflight
========================

Checks the plugin package against the things that actually get an upload
rejected or bounced back to Draft. Run it before every submission:

    python3 tools/preflight.py          # normal: failures + warnings only
    python3 tools/preflight.py -v       # verbose: every check

Exit 0 = ready to zip. Exit 1 = do not upload yet.

The one thing this cannot check is whether the C++ compiles. Fab runs its own
build per engine version, and a compile error sends the submission back to
Draft — so always build locally first.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGIN = ROOT / "plugin"

PASS, FAIL, WARN = "pass", "fail", "warn"
results = []


def record(status, message):
    results.append((status, message))


def require(condition, message):
    """Hard requirement — blocks submission."""
    record(PASS if condition else FAIL, message)


def soft(condition, message):
    """Should fix, does not block."""
    record(PASS if condition else WARN, message)


# ---------------------------------------------------------------- structure
def check_structure():
    for sub in ("Config", "Content", "Resources", "Source"):
        require((PLUGIN / sub).is_dir(), f"plugin/{sub}/ exists")

    uplugins = sorted(PLUGIN.glob("*.uplugin"))
    require(len(uplugins) == 1, f"exactly one .uplugin at plugin/ root (found {len(uplugins)})")
    if len(uplugins) != 1:
        return

    try:
        data = json.loads(uplugins[0].read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        require(False, f".uplugin parses as JSON ({exc})")
        return
    require(True, ".uplugin parses as JSON")

    for key in ("FileVersion", "Version", "VersionName", "FriendlyName",
                "Description", "Category", "EngineVersion", "CreatedBy", "Modules"):
        require(key in data, f".uplugin declares '{key}'")

    # Placeholders left in shipping metadata
    for key, value in data.items():
        if not isinstance(value, str):
            continue
        if "REPLACE_WITH" in value or "PLACEHOLDER" in value.upper():
            require(False, f".uplugin '{key}' still holds a placeholder: {value}")
        if ".example" in value or value.startswith("http://your"):
            soft(False, f".uplugin '{key}' points at an example URL: {value}")

    require(data.get("CanContainContent") is True,
            ".uplugin sets CanContainContent: true (needed to ship Content/)")

    modules = data.get("Modules") or []
    require(len(modules) >= 1, "at least one module is declared")

    runtime_count = 0
    for m in modules:
        name = m.get("Name", "?")
        mtype = m.get("Type", "?")
        phase = m.get("LoadingPhase", "?")
        if mtype == "Runtime":
            runtime_count += 1
            require(phase == "Default",
                    f"module '{name}' is Runtime with LoadingPhase Default (found {phase})")
        elif mtype == "Editor":
            require(phase in ("PostEngineInit", "Default"),
                    f"editor module '{name}' uses a sane LoadingPhase (found {phase})")

        src = PLUGIN / "Source" / name
        require(src.is_dir(), f"Source/{name}/ exists")
        if not src.is_dir():
            continue

        builds = sorted(src.glob("*.Build.cs"))
        require(len(builds) == 1,
                f"Source/{name}/ has exactly one .Build.cs (found {len(builds)})")
        require((src / "Public").is_dir() or (src / "Private").is_dir(),
                f"Source/{name}/ has Public/ or Private/")

        if builds:
            text = builds[0].read_text(encoding="utf-8", errors="ignore")
            require("ModuleRules" in text, f"{builds[0].name} derives from ModuleRules")
            require(re.search(r'"Core"', text) is not None,
                    f"{builds[0].name} lists \"Core\" as a dependency")
            for banned in ('"UnrealEd"', '"EditorScriptingUtilities"'):
                if mtype == "Runtime" and banned in text:
                    require(False, f"{builds[0].name} (Runtime) must not depend on {banned}")

    require(runtime_count >= 1,
            "at least one Runtime module exists (Fab requires a code module)")


# ---------------------------------------------------------------- code hygiene
def check_code():
    sources_list = sorted(PLUGIN.rglob("*.cpp")) + sorted(PLUGIN.rglob("*.h"))
    require(len(sources_list) >= 10, f"plugin ships {len(sources_list)} C++ files")

    for path in sources_list:
        text = path.read_text(encoding="utf-8", errors="ignore")
        rel = path.relative_to(PLUGIN)

        if "DialogueSuiteEditor" in rel.parts:
            continue

        if re.search(r'#include\s*[<"](UnrealEd/|Editor/|AssetTools/|ToolMenus/|'
                     r'GraphEditor/|LevelEditor/)', text):
            require(False, f"{rel}: runtime source includes an editor-only header")

    for pub in sorted((PLUGIN / "Source").rglob("*.h")):
        if "Public" not in pub.parts:
            continue
        text = pub.read_text(encoding="utf-8", errors="ignore")
        if re.search(r'#include\s*"[^"]*Private/', text):
            require(False, f"{pub.name}: public header includes from Private/")

    # UCLASS/USTRUCT exported symbols must carry the module API macro
    for pub in sorted((PLUGIN / "Source").rglob("*.h")):
        if "Public" not in pub.parts:
            continue
        text = pub.read_text(encoding="utf-8", errors="ignore")
        for m in re.finditer(r"^(class|struct)\s+(?:DIALOGUESUITE_API\s+)?(\w+)", text, re.M):
            name, macro = m.group(2), m.group(0)
            # only structs/classes preceded by a UCLASS/USTRUCT block matter
            start = max(0, m.start() - 300)
            block = text[start:m.start()]
            if "UCLASS(" in block or "USTRUCT(" in block:
                require("DIALOGUESUITE_API" in macro,
                        f"{pub.name}: {name} is exported with DIALOGUESUITE_API")

    leftovers = 0
    for path in sources_list:
        text = path.read_text(encoding="utf-8", errors="ignore")
        leftovers += len(re.findall(r"\b(TODO|FIXME|HACK)\b", text))
    soft(leftovers == 0, f"no TODO/FIXME markers left in source (found {leftovers})")

    # Content must ship at least something usable
    content = PLUGIN / "Content"
    # Fab rejects zip archives that contain unused (empty) folders.
    empties = [d for d in PLUGIN.rglob("*") if d.is_dir() and not any(d.iterdir())]
    require(not empties,
            f"no empty folders in the plugin (found {[str(e.relative_to(PLUGIN)) for e in empties]})"
            if empties else "no empty folders in the plugin")

    # A demo that ships as C++ is as good as a demo map, and needs no .uasset.
    demo_sources = [c for c in sources_list if "Demo" in c.name]
    uassets = list(content.rglob("*.uasset")) if content.is_dir() else []

    require(len(demo_sources) >= 1 or len(uassets) >= 1,
            "the plugin ships a runnable demo (C++ actor or .uasset)")
    if demo_sources:
        record(PASS, f"demo ships as C++ ({len(demo_sources)} file(s)) — no .uasset needed")


# ---------------------------------------------------------------- resources
def check_resources():
    icon = PLUGIN / "Resources" / "Icon128.png"
    require(icon.is_file(), "Resources/Icon128.png exists (required by the editor)")
    if not icon.is_file():
        return

    raw = icon.read_bytes()
    require(raw[:8] == b"\x89PNG\r\n\x1a\n", "Icon128.png is a valid PNG")
    if raw[:8] == b"\x89PNG\r\n\x1a\n":
        w = int.from_bytes(raw[16:20], "big")
        h = int.from_bytes(raw[20:24], "big")
        require((w, h) == (128, 128), f"Icon128.png is 128x128 (found {w}x{h})")

    kb = len(raw) / 1024
    soft(kb < 512, f"Icon128.png is {kb:.0f} KB (under 512 KB)")

    big = PLUGIN / "Resources" / "Icon512.png"
    soft(big.is_file(), "Resources/Icon512.png exists (used by the marketplace listing)")


# ---------------------------------------------------------------- docs
def check_docs():
    docs = ROOT / "docs"
    pages = sorted((docs / "docs").rglob("*.md")) if (docs / "docs").is_dir() else []

    require((docs / "docs" / "index.md").is_file(), "docs/docs/index.md exists")
    require(len(pages) >= 15, f"documentation has {len(pages)} English pages")

    recipes = sorted((docs / "docs" / "recipes").glob("*.md")) if (docs / "docs" / "recipes").is_dir() else []
    require(len(recipes) >= 25, f"{len(recipes)} recipe pages ship with the docs")

    for page in pages:
        text = page.read_text(encoding="utf-8", errors="ignore")
        latin = len(re.findall(r"[A-Za-z]", text))
        arabic = len(re.findall(r"[\u0600-\u06FF]", text))
        if latin < 200:
            require(False, f"{page.relative_to(docs / 'docs')} has almost no English text")
        elif arabic > latin:
            require(False, f"{page.relative_to(docs / 'docs')} is mostly non-English")

    mk = docs / "mkdocs.yml"
    require(mk.is_file(), "docs/mkdocs.yml exists (site is buildable)")
    if not mk.is_file():
        return

    nav = re.findall(r":\s+([A-Za-z0-9_\-/]+\.md)\s*$", mk.read_text(encoding="utf-8"), re.M)
    missing = [n for n in nav if not (docs / "docs" / n).is_file()]
    require(not missing, f"every mkdocs nav entry resolves ({len(nav)} entries)"
            if not missing else f"mkdocs nav points at missing pages: {missing}")

    on_disk = {str(p.relative_to(docs / "docs")) for p in pages}
    orphans = sorted(on_disk - set(nav))
    soft(not orphans, f"every page is in the nav (orphans: {orphans})" if orphans
         else "every page is in the nav")


# ---------------------------------------------------------------- sample data
def check_sample_data():
    csv_dir = PLUGIN / "Content" / "Dialogue"
    files = sorted(csv_dir.glob("*.csv")) if csv_dir.is_dir() else []
    require(len(files) >= 1, f"sample dialogue CSV ships ({len(files)} file)")

    for f in files:
        require(re.fullmatch(r"[A-Za-z0-9_\-]+\.csv", f.name) is not None,
                f"{f.name}: filename is alphanumeric + underscore only")

    validator = ROOT / "tools" / "test_csv_roundtrip.py"
    soft(validator.is_file(), "tools/test_csv_roundtrip.py ships (buyers can validate in CI)")


# ---------------------------------------------------------------- media gallery
def check_media():
    media = ROOT / "listing" / "media"
    images = sorted(media.glob("*.png")) if media.is_dir() else []

    require(len(images) >= 1, "listing media gallery has at least one image")
    if not images:
        return

    total = 0
    for img in images:
        raw = img.read_bytes()
        total += len(raw)

        if raw[:8] != b"\x89PNG\r\n\x1a\n":
            require(False, f"{img.name}: not a PNG")
            continue

        w = int.from_bytes(raw[16:20], "big")
        h = int.from_bytes(raw[20:24], "big")
        require(w >= 1920 and h >= 1080,
                f"{img.name}: {w}x{h} meets Fab's 1920x1080 minimum")
        require(len(raw) < 3 * 1024 * 1024,
                f"{img.name}: {len(raw)/1024:.0f} KB is under the 3 MB limit")

    soft(total < 25 * 1024 * 1024,
         f"gallery total {total/1024/1024:.1f} MB is under Fab's 25 MB cap")


# ---------------------------------------------------------------- run
def main():
    verbose = "-v" in sys.argv or "--verbose" in sys.argv

    check_structure()
    check_code()
    check_resources()
    check_docs()
    check_sample_data()
    check_media()

    fails = [m for s, m in results if s == FAIL]
    warns = [m for s, m in results if s == WARN]
    passes = [m for s, m in results if s == PASS]

    print("=" * 74)
    print("  FAB SUBMISSION PREFLIGHT — Dialogue Suite Pro")
    print("=" * 74)

    if verbose:
        for status, msg in results:
            mark = {PASS: "\033[92m✓\033[0m", FAIL: "\033[91m✗\033[0m",
                    WARN: "\033[93m!\033[0m"}[status]
            print(f"  {mark} {msg}")
    else:
        for msg in fails:
            print(f"  \033[91m✗\033[0m {msg}")
        for msg in warns:
            print(f"  \033[93m!\033[0m {msg}")
        if not fails and not warns:
            print("  \033[92m✓\033[0m all checks passed")

    print("-" * 74)
    print(f"  {len(passes)} passed   {len(fails)} blocking   {len(warns)} warnings")

    if fails:
        print("\n  \033[91mNOT READY TO UPLOAD\033[0m — fix the blocking items above.\n")
        return 1

    if warns:
        print("\n  \033[92mREADY\033[0m with warnings — safe to upload, but tidy these first.\n")
        return 0

    print("\n  \033[92mREADY TO UPLOAD\033[0m\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
