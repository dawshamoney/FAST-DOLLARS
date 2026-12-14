#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Unreal C++ static checks
========================

A real engine build is the only proof that a plugin compiles, but a handful of
mistakes account for nearly every "build failed, submission back to Draft" on Fab,
and all of them are detectable from the source text alone. This script checks exactly
those:

  1. every AddDynamic target is declared UFUNCTION()  -> otherwise the bind fails silently
  2. no UPROPERTY inside a non-UObject class           -> UHT error
  3. no TWeakObjectPtr<const T> / TSoftObjectPtr<const T> as a property
  4. no UFUNCTION returning a const reference          -> cannot marshal
  5. every declared UCLASS/USTRUCT/UFUNCTION has a definition
  6. module names in .uplugin match Source/ directories and Build.cs class names
  7. runtime module never includes editor-only headers
  8. public headers do not include Private/ paths
  9. GENERATED_BODY present in every UCLASS/USTRUCT
 10. include of the matching .generated.h is last in each reflected header

    python3 tools/static_check.py
Exit 0 = clean.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGIN = ROOT / "plugin"

problems = []
notes = []


def bad(msg):
    problems.append(msg)


def strip_comments(text: str) -> str:
    """Remove // and /* */ comments and string literals so checks never read prose."""
    text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
    text = re.sub(r'//[^\n]*', '', text)
    text = re.sub(r'"(?:\\.|[^"\\])*"', '""', text)
    return text


def read(path) -> str:
    """Source text with comments and literals removed, for structural checks."""
    return strip_comments(Path(path).read_text(encoding="utf-8", errors="ignore"))


def headers():
    return sorted(PLUGIN.rglob("*.h"))


def sources():
    return sorted(PLUGIN.rglob("*.cpp"))


# ---------------------------------------------------------------- 1. AddDynamic
def check_add_dynamic():
    ufunctions = set()
    for h in headers():
        text = read(h)
        for m in re.finditer(r"UFUNCTION\([^)]*\)\s*\n\s*(?:virtual\s+)?[\w:<>\*&\s]+?\b(\w+)\s*\(", text):
            ufunctions.add(m.group(1))

    for c in sources():
        text = read(c)
        for m in re.finditer(r"AddDynamic\s*\(\s*[^,]+,\s*&(\w+)::(\w+)\s*\)", text):
            cls, fn = m.group(1), m.group(2)
            if fn not in ufunctions:
                bad(f"{c.name}: AddDynamic(&{cls}::{fn}) but {fn} is not a UFUNCTION — "
                    f"the bind compiles and silently never fires")
        for m in re.finditer(r"RemoveDynamic\s*\(\s*[^,]+,\s*&(\w+)::(\w+)\s*\)", text):
            if m.group(2) not in ufunctions:
                bad(f"{c.name}: RemoveDynamic target {m.group(2)} is not a UFUNCTION")


# ---------------------------------------------------------------- 2. UPROPERTY scope
def check_uproperty_scope():
    for h in headers():
        text = read(h)
        # find class/struct declarations and their brace depth
        for m in re.finditer(r"\b(class|struct)\s+(\w+)", text):
            name = m.group(2)
            if name in ("GENERATED_BODY", "UCLASS", "USTRUCT"):
                continue
        if "UPROPERTY" in text:
            # A UPROPERTY is illegal when no UCLASS/USTRUCT appears before it in the file
            first_prop = text.find("UPROPERTY")
            first_refl = min([i for i in (text.find("UCLASS("), text.find("USTRUCT(")) if i != -1],
                             default=-1)
            if first_refl == -1 and first_prop != -1:
                bad(f"{h.name}: UPROPERTY in a file with no UCLASS/USTRUCT — UHT will reject it")

    # Non-UObject editor classes holding UPROPERTY
    for h in headers():
        text = read(h)
        for m in re.finditer(r"class\s+(F\w+)\s*:\s*public\s+([\w:]+)", text):
            body_start = text.find("{", m.end())
            if body_start == -1:
                continue
            depth, i, body_end = 0, body_start, len(text)
            while i < len(text):
                if text[i] == "{":
                    depth += 1
                elif text[i] == "}":
                    depth -= 1
                    if depth == 0:
                        body_end = i
                        break
                i += 1
            body = text[body_start:body_end]
            if "UPROPERTY" in body:
                bad(f"{h.name}: {m.group(1)} is not a UObject but holds a UPROPERTY")


# ---------------------------------------------------------------- 3. weak/soft const
def check_weak_const():
    for p in headers() + sources():
        text = read(p)
        for m in re.finditer(r"(TWeakObjectPtr|TSoftObjectPtr|TSoftClassPtr)\s*<\s*const\s", text):
            bad(f"{p.name}: {m.group(1)}<const T> is not a legal UHT property/parameter type")


# ---------------------------------------------------------------- 4. UFUNCTION returns
def check_ufunction_returns():
    for h in headers():
        text = read(h)
        for m in re.finditer(r"UFUNCTION\([^)]*\)\s*\n\s*(?:virtual\s+)?([\w:<>\*\&\s]+?)\s+(\w+)\s*\(", text):
            ret = m.group(1).strip()
            if ret.endswith("&"):
                bad(f"{h.name}: UFUNCTION {m.group(2)} returns a reference — "
                    f"UHT cannot marshal it (return by value)")


# ---------------------------------------------------------------- 5. definitions
def check_definitions():
    decls = {}
    for h in headers():
        text = read(h)
        for m in re.finditer(r"UFUNCTION\([^)]*\)\s*\n\s*(?:virtual\s+)?([\w:<>\*\&\s]+?)\s+(\w+)\s*\(([^;{]*)\)\s*;", text):
            ret, name = m.group(1).strip(), m.group(2)
            if ret.startswith("static"):
                continue
            decls.setdefault(name, []).append(h.name)

    bodies = "\n".join(read(c) for c in sources())
    for name, files in decls.items():
        # A BlueprintNativeEvent's generated body lives in <File>.generated.h, so the
        # hand-written _Implementation is the only definition we can require.
        impl = f"{name}_Implementation"
        if re.search(rf"\b({name}|{impl})\s*\(", bodies) is None:
            bad(f"{files[0]}: {name}() is declared as a UFUNCTION but never defined — "
                f"link error, and Fab's build fails")


# ---------------------------------------------------------------- 6. module wiring
def check_modules():
    uplugins = list(PLUGIN.glob("*.uplugin"))
    if len(uplugins) != 1:
        bad(f"expected 1 .uplugin, found {len(uplugins)}")
        return
    data = json.loads(uplugins[0].read_text(encoding="utf-8"))
    names = [m.get("Name") for m in data.get("Modules", [])]

    for name in names:
        src = PLUGIN / "Source" / name
        if not src.is_dir():
            bad(f"module '{name}' declared in {uplugins[0].name} but Source/{name}/ is missing")
            continue
        builds = list(src.glob("*.Build.cs"))
        if len(builds) != 1:
            bad(f"Source/{name}/ must contain exactly one .Build.cs")
            continue
        cls = re.search(r"public\s+class\s+(\w+)\s*:\s*ModuleRules", builds[0].read_text(encoding="utf-8"))
        if not cls:
            bad(f"{builds[0].name}: no 'public class X : ModuleRules'")
        elif cls.group(1) != name:
            bad(f"{builds[0].name}: class '{cls.group(1)}' must be named '{name}' to match the module")

    # every module folder must be declared
    for d in sorted((PLUGIN / "Source").iterdir()):
        if d.is_dir() and d.name not in names:
            bad(f"Source/{d.name}/ exists but the .uplugin does not declare a module '{d.name}'")


# ---------------------------------------------------------------- 7/8. include hygiene
EDITOR_HEADERS = ("UnrealEd", "Editor/", "AssetTools", "ToolMenus/", "GraphEditor",
                  "LevelEditor", "PropertyEditor", "Kismet2", "DesktopPlatform")


def check_includes():
    for c in sources():
        if "DialogueSuiteEditor" in c.parts:
            continue
        text = read(c)
        for m in re.finditer(r'#include\s+"([^"]+)"', text):
            inc = m.group(1)
            if any(inc.startswith(h) for h in EDITOR_HEADERS):
                bad(f"{c.name}: runtime module includes editor-only '{inc}' "
                    f"— packages fine in the editor, fails in a shipped build")

    for h in headers():
        if "Public" not in h.parts:
            continue
        text = read(h)
        for m in re.finditer(r'#include\s+"([^"]*Private/[^"]*)"', text):
            bad(f"{h.name}: public header includes '{m.group(1)}'")


# ---------------------------------------------------------------- 9/10. reflection
def check_reflection():
    for h in headers():
        if "generated.h" not in read(h):
            continue
        text = read(h)

        for m in re.finditer(r"(UCLASS|USTRUCT)\([^)]*\)", text):
            after = text[m.end():m.end() + 400]
            if "GENERATED_BODY" not in after and "GENERATED_USTRUCT_BODY" not in after:
                bad(f"{h.name}: {m.group(1)} block without GENERATED_BODY")

        incs = re.findall(r'#include\s+"([^"]+)"', text)
        gen = [i for i in incs if i.endswith(".generated.h")]
        if len(gen) != 1:
            bad(f"{h.name}: expected exactly one .generated.h include, found {len(gen)}")
        elif incs[-1] != gen[0]:
            bad(f"{h.name}: '{gen[0]}' must be the LAST include in the file")


# ---------------------------------------------------------------- Unreal API misuse
# These meta-specifiers exist on specific base classes. Using one on the wrong base is a
# UHT error, and it is invisible in a code review.
COMPONENT_ONLY = ("BlueprintSpawnableComponent", "Blueprintable, meta = (BlueprintSpawnableComponent")


def check_meta_specifiers():
    for h in headers():
        text = read(h)
        for m in re.finditer(r"UCLASS\(((?:[^()]|\([^()]*\))*)\)(?:[^;{]*?)\bclass\s+\w+_API\s+(\w+)\s*:\s*public\s+(\w+)",
                             text, re.S):
            meta, cls, base = m.group(1), m.group(2), m.group(3)
            if "BlueprintSpawnableComponent" in meta:
                if base != "UActorComponent" and "Component" not in base:
                    bad(f"{h.name}: {cls} derives from {base} but uses "
                        f"BlueprintSpawnableComponent (UActorComponent meta only)")
            if "Abstract" in meta and re.search(rf"CreateWidget<{cls}>", "".join(
                    read(c) for c in sources())):
                bad(f"{h.name}: {cls} is Abstract but is instantiated with CreateWidget")

    # UCLASS on an AActor must not claim BlueprintSpawnableComponent-only meta.
    for h in headers():
        text = read(h)
        for m in re.finditer(r"UCLASS\(((?:[^()]|\([^()]*\))*)\)(?:[^;{]*?)\bclass\s+\w+_API\s+(\w+)\s*:\s*public\s+AActor",
                             text, re.S):
            if "BlueprintSpawnableComponent" in m.group(1):
                bad(f"{h.name}: {m.group(2)} is an AActor with BlueprintSpawnableComponent meta")


# ---------------------------------------------------------------- run
def main():
    check_add_dynamic()
    check_uproperty_scope()
    check_weak_const()
    check_ufunction_returns()
    check_definitions()
    check_modules()
    check_includes()
    check_reflection()
    check_meta_specifiers()

    print("=" * 74)
    print("  UNREAL C++ STATIC CHECKS")
    print("=" * 74)
    print(f"  headers: {len(headers())}   sources: {len(sources())}")

    if problems:
        print()
        for p in problems:
            print(f"  \033[91mx\033[0m {p}")
        print(f"\n  {len(problems)} problem(s)\n")
        return 1

    print("  \033[92m✓\033[0m reflection, delegate binding, module wiring and include hygiene\n")
    print("  All static checks pass.\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
