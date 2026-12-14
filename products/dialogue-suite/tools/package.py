#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Build the Fab upload archive.
=============================

Fab wants a zip containing ONE top-level folder named after the plugin, with the
`.uplugin` file directly inside it together with `Config/`, `Content/`, `Resources/`
and `Source/`. A wrapper folder with the wrong name, or a zip whose root is the
`.uplugin` itself, is the most common cause of an upload being rejected.

    python3 tools/package.py

Output:
    dist/DialogueSuite.zip                 <- upload this
    dist/DialogueSuite-<version>-<date>.zip <- archived copy of the same bytes
    dist/MANIFEST.txt                      <- what is inside, for your own records

Refuses to build when preflight has blocking errors.
"""

import hashlib
import json
import shutil
import subprocess
import sys
import zipfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGIN = ROOT / "plugin"
DIST = ROOT / "dist"

# Files that must never ship inside a Fab archive.
EXCLUDE_DIRS = {"__pycache__", ".git", "Intermediate", "Binaries", "Saved",
                "DerivedDataCache", ".vs", ".idea", "node_modules"}
EXCLUDE_SUFFIX = {".pyc", ".pdb", ".obj", ".o", ".lib", ".dll", ".exp", ".ilk",
                  ".suo", ".DS_Store", ".bak", ".orig", ".rej"}


def collect() -> list:
    files = []
    for path in PLUGIN.rglob("*"):
        if not path.is_file():
            continue
        if any(part in EXCLUDE_DIRS for part in path.parts):
            continue
        if path.suffix.lower() in EXCLUDE_SUFFIX or path.name in EXCLUDE_SUFFIX:
            continue
        files.append(path)
    return sorted(files)


def tree_report(files: list) -> str:
    lines = []
    for f in files:
        rel = f.relative_to(PLUGIN)
        kb = f.stat().st_size / 1024
        lines.append(f"  {str(rel):<58} {kb:8.1f} KB")
    return "\n".join(lines)


def main() -> int:
    # ---------------------------------------------------------------- preflight
    print("Running preflight ...")
    result = subprocess.run([sys.executable, str(ROOT / "tools" / "preflight.py")],
                            capture_output=True, text=True)
    if result.returncode != 0:
        print(result.stdout)
        print("Preflight failed — not packaging. Fix the items above first.")
        return 1
    for line in result.stdout.splitlines():
        if "passed" in line and "blocking" in line:
            print(line.strip())

    # ---------------------------------------------------------------- version
    uplugin = next(PLUGIN.glob("*.uplugin"))
    meta = json.loads(uplugin.read_text(encoding="utf-8"))
    name = uplugin.stem                      # e.g. "DialogueSuite"
    version = meta.get("VersionName", "0.0.0")
    engine = meta.get("EngineVersion", "?")

    files = collect()
    if not files:
        print("Nothing to package.")
        return 1

    # ---------------------------------------------------------------- zip
    DIST.mkdir(exist_ok=True)
    plain = DIST / f"{name}.zip"
    stamped = DIST / f"{name}-{version}-{date.today().isoformat()}.zip"

    for target in (plain, stamped):
        if target.exists():
            target.unlink()
        with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for f in files:
                zf.write(f, arcname=f"{name}/{f.relative_to(PLUGIN)}")

    # ---------------------------------------------------------------- manifest
    total = sum(f.stat().st_size for f in files)
    manifest = DIST / "MANIFEST.txt"
    manifest.write_text(
        f"""Dialogue Suite Pro — Fab upload manifest
=========================================

Plugin folder : {name}/
Version       : {version}
Engine        : UE {engine}
Built         : {date.today().isoformat()}
Files         : {len(files)}
Uncompressed  : {total / 1024 / 1024:.2f} MB
Archive       : {plain.name} ({plain.stat().st_size / 1024:.1f} KB)
SHA-256       : {hashlib.sha256(plain.read_bytes()).hexdigest()}

Contents
--------
{tree_report(files)}

Upload
------
1. Fab > Add new product > Tools & Plugins > Code Plugin
2. Select {plain.name}
3. Choose the UE versions you support (each is compiled by Fab — a failure
   sends the submission back to Draft)
4. Paste the listing copy from listing/listing-page.md
5. Upload the media gallery (images >= 1920x1080)

Upload steps
------------
1. fab.com > Add new product > Tools & Plugins > Code Plugin > Unreal Engine
2. Upload this archive. Select UE 5.4 FIRST — every selected version is compiled
   by Fab, and one failing version stops the whole submission.
3. If the build fails, Fab returns the compiler log. Send it back verbatim; the
   fix is usually one include or one deprecated API.
4. Product details come from listing/listing-page.md (title, description, 20 tags).
5. Gallery: listing/media/*.png (six 1920x1080 slides, 01-hero.png is the thumbnail).

Known gap
---------
Content/ ships two sample CSVs and no .uasset, so there is no demo map to open.
The build will pass; a human reviewer may still ask for one. DEMO_MAP.md is the
build sheet. Do not describe the gallery as engine screenshots — the slides carry
a "DESIGN SLIDE" label on purpose.

Checklist
---------
[ ] Built and tested in a local host project on UE {engine}
[ ] Demo map opens and the six interactions in DEMO_MAP.md work
[ ] Listing text and media ready
[ ] AI-usage disclosure set (required when any generation tool was used)
""",
        encoding="utf-8",
    )

    # ---------------------------------------------------------------- report
    print()
    print("=" * 66)
    print(f"  Packaged {name} {version}  (UE {engine})")
    print("=" * 66)
    print(f"  files        {len(files)}")
    print(f"  uncompressed {total / 1024 / 1024:.2f} MB")
    print(f"  archive      {plain.stat().st_size / 1024:.1f} KB")
    print(f"  sha256       {hashlib.sha256(plain.read_bytes()).hexdigest()[:32]}...")
    print()
    print(f"  upload this: {plain.relative_to(ROOT)}")
    print(f"  archive copy: {stamped.relative_to(ROOT)}")
    print(f"  manifest:     {manifest.relative_to(ROOT)}")

    # ---------------------------------------------------------------- verify
    with zipfile.ZipFile(plain) as zf:
        bad = zf.testzip()
        names = zf.namelist()
        roots = {n.split("/")[0] for n in names}
        has_uplugin = any(n.count("/") == 1 and n.endswith(".uplugin") for n in names)

    print()
    if bad:
        print(f"  \033[91mCORRUPT\033[0m member: {bad}")
        return 1
    if roots != {name}:
        print(f"  \033[91mWRONG ROOT\033[0m — expected only '{name}/', found {roots}")
        return 1
    if not has_uplugin:
        print("  \033[91mMISSING .uplugin\033[0m at the archive root")
        return 1

    print(f"  \033[92mVERIFIED\033[0m — single root '{name}/', .uplugin present, archive intact")
    print("  Ready for upload.\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
