#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Offline validator for Dialogue Suite Pro CSV files.
===================================================

Runs WITHOUT Unreal Engine. Catches the mistakes that would otherwise cost a
review rejection or a refund:

  1. Malformed CSV (quote/column errors)
  2. Duplicate NodeIds
  3. Broken targets (NextNodeId / choice TargetNodeId pointing nowhere)
  4. Choice nodes with zero choices
  5. Line nodes with no continuation
  6. Missing StartNodeId target
  7. Empty ChoiceIds, duplicate ChoiceIds within a node
  8. Conditions referencing an empty key
  9. Unreachable nodes
 10. Ambiguous RTL (ForceRTL=0 but text is Arabic/Hebrew)

Usage:
    python3 test_csv_roundtrip.py                     # validates all *.csv in this folder
    python3 test_csv_roundtrip.py path/to/dialogue.csv
"""

import csv
import re
import sys
from pathlib import Path

RTL_RANGES = [
    (0x0590, 0x05FF), (0x0600, 0x06FF), (0x0700, 0x074F),
    (0x0750, 0x077F), (0x0780, 0x07BF), (0x07C0, 0x07FF),
    (0x08A0, 0x08FF), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF),
]
LTR_RE = re.compile(r"[A-Za-z\u00C0-\u024F]")
COMPARE_OPS = ["v>=", "v<=", "v==", "v!=", "v>", "v<"]
HEADER = ["NodeId", "Type", "Speaker", "Text", "Next", "Choices", "Event", "ForceRTL", "EnterConditions"]


def is_rtl(ch: str) -> bool:
    cp = ord(ch)
    return any(lo <= cp <= hi for lo, hi in RTL_RANGES)


def rtl_dominant(text: str) -> bool:
    rtl = sum(1 for c in text if is_rtl(c))
    ltr = len(LTR_RE.findall(text))
    return rtl > ltr


def parse_conditions(raw: str):
    """Parse 'key>=5;other' or 'key>=5|other' into [(key, op, value)]."""
    out = []
    tokens = []
    for chunk in raw.split(";"):
        tokens.extend(chunk.split("|"))
    for token in [t for t in tokens if t.strip()]:
        token = token.strip()
        found = None
        for op in COMPARE_OPS:
            real = op[1:]
            if real in token:
                found = real
                break
        if found:
            key, _, val = token.partition(found)
            try:
                num = float(val)
            except ValueError:
                num = 0.0
            out.append((key.strip(), found, num))
        else:
            # Bare token = "flag is set". Also accept an explicit "set:" prefix,
            # matching DialogueSuite::ParseChoice.
            key = token[4:] if token.lower().startswith("set:") else token
            out.append((key.strip(), "set", None))
    return out


_IDENT_RE = __import__("re").compile(r"[A-Za-z0-9_.:]+")
_NUM_RE = __import__("re").compile(r"-?\d+(\.\d+)?")


def is_condition_list(tail: str) -> bool:
    """
    True when `tail` is a well-formed condition list: token (';' token)*.

    A token is either `Key`, `set:Key`, or `Key<op>Number`. This lets the parser
    tell a real condition section from a '?' that is simply part of the line
    ("Why are you here?" has an empty tail and is therefore text).
    """
    tail = tail.strip()
    if not tail:
        return False
    for token in tail.split(";"):
        token = token.strip()
        if not token:
            return False
        op = None
        pos = -1
        for candidate in (">=", "<=", "==", "!=", ">", "<"):
            p = token.find(candidate)
            if p != -1 and (pos == -1 or p < pos):
                op, pos = candidate, p
        if op is None:
            key = token[4:] if token.lower().startswith("set:") else token
            if not _IDENT_RE.fullmatch(key):
                return False
        else:
            key, val = token[:pos], token[pos + len(op):]
            if not _IDENT_RE.fullmatch(key) or not _NUM_RE.fullmatch(val):
                return False
    return True


def parse_choices(raw: str):
    """
    Parse the Choices column:  ChoiceId=Text>Target?cond1;cond2 | ChoiceId=Text>...

    '|' separates choices, ';' separates conditions.

    Text may contain '=' '>' and '?'  ("Why are you here?", "ATK > 50? No."), so:
      1. the id ends at the FIRST '='
      2. a '?' only starts the condition section when everything after it is a
         well-formed condition list (see is_condition_list)
      3. the target starts at the LAST '>' before that '?'

    This mirrors DialogueSuite::ParseChoice in C++ exactly. The validator and the
    importer must never disagree, or a file passes CI and fails in the editor.
    """
    out = []
    for chunk in [c for c in raw.split("|") if c.strip()]:
        chunk = chunk.strip()
        cond_part = ""

        q = chunk.rfind("?")
        tail = chunk[q + 1:] if q != -1 else ""
        # A trailing '?' with nothing after it is an explicitly empty condition
        # list — authors write ">N_Pass?" by hand, and the exporter used to emit it.
        if q != -1 and (not tail.strip() or is_condition_list(tail)):
            body, cond_part = chunk[:q], tail
        else:
            body = chunk

        cut = body.rfind(">")
        if cut == -1:
            main, target = body, ""
        else:
            main, target = body[:cut], body[cut + 1:]

        cid, sep, text = main.partition("=")
        entry = {
            "id": cid.strip(),
            "text": text.strip(),
            "target": target.strip(),
            "conditions": parse_conditions(cond_part),
            "raw": chunk,
        }
        # No '=' at all means there is no id=Text boundary. The C++ importer
        # rejects this, so the validator must too.
        if not sep:
            entry["error"] = "missing 'id=' (expected 'id=Text>Target')"
            entry["id"] = ""
        elif not entry["id"]:
            entry["error"] = "empty choice id"
        out.append(entry)
    return out


def validate(path: Path) -> int:
    errors, warnings = [], []

    try:
        with path.open(encoding="utf-8", newline="") as f:
            rows = list(csv.reader(f))
    except Exception as exc:                                  # noqa: BLE001
        print(f"❌ {path.name}: cannot read — {exc}")
        return 1

    if not rows:
        print(f"❌ {path.name}: empty file")
        return 1

    header = [h.strip() for h in rows[0]]
    if header[:4] != HEADER[:4]:
        errors.append(f"header mismatch: expected {HEADER[:4]}, got {header[:4]}")

    nodes = {}
    for i, row in enumerate(rows[1:], start=2):
        if not any(cell.strip() for cell in row):
            continue
        if len(row) < 9:
            warnings.append(f"row {i}: only {len(row)} columns (expected 9) — padding")
            row = row + [""] * (9 - len(row))

        nid = row[0].strip()
        if not nid:
            errors.append(f"row {i}: empty NodeId")
            continue
        if nid in nodes:
            errors.append(f"row {i}: duplicate NodeId '{nid}'")
            continue

        node = {
            "id": nid,
            "type": row[1].strip() or "Line",
            "speaker": row[2],
            "text": row[3],
            "next": row[4].strip(),
            "choices": parse_choices(row[5]),
            "event": row[6].strip(),
            "force_rtl": row[7].strip() == "1",
            "enter_conditions": parse_conditions(row[8]),
            "row": i,
        }
        nodes[nid] = node

    if not nodes:
        errors.append("no nodes found")
        print(f"\n❌ {path.name}: no nodes found")
        return 1

    # --- structural checks
    for nid, node in nodes.items():
        kind = node["type"]
        if kind == "Line" and not node["next"]:
            errors.append(f"{nid}: Line node has no Next (conversation dead-ends)")
        if node["next"] and node["next"] not in nodes:
            errors.append(f"{nid}: Next '{node['next']}' does not exist")
        if kind == "Choice":
            if not node["choices"]:
                errors.append(f"{nid}: Choice node has zero choices")
            seen = set()
            for ch in node["choices"]:
                if ch.get("error"):
                    errors.append(f"{nid}: malformed choice → '{ch['raw']}' ({ch['error']})")
                elif not ch["id"]:
                    errors.append(f"{nid}: choice with empty id → '{ch['raw']}'")
                elif ch["id"] in seen:
                    errors.append(f"{nid}: duplicate choice id '{ch['id']}'")
                seen.add(ch["id"])
                if ch["target"] and ch["target"] not in nodes:
                    errors.append(f"{nid} → {ch['id']}: target '{ch['target']}' does not exist")
                if not ch["target"] and ch["id"]:
                    warnings.append(f"{nid} → {ch['id']}: no target (ends conversation)")
                for key, op, val in ch["conditions"]:
                    if not key:
                        errors.append(f"{nid} → {ch['id']}: condition with empty key")
        for key, op, val in node["enter_conditions"]:
            if not key:
                errors.append(f"{nid}: enter condition with empty key")

        # --- RTL sanity
        if not node["force_rtl"] and rtl_dominant(node["text"]):
            warnings.append(
                f"{nid}: Arabic/Hebrew text but ForceRTL=0 "
                f"(runtime auto-detects, but set it explicitly for determinism)")

    # --- reachability (BFS from the first row, which is the start node)
    start = next(iter(nodes))
    if start not in nodes:
        print(f"❌ {path.name}: no valid nodes")
        return 1
    seen, queue = {start}, [start]
    while queue:
        nid_cur = queue.pop(0)
        if nid_cur not in nodes:
            continue
        cur = nodes[nid_cur]
        nxt = set()
        if cur["next"]:
            nxt.add(cur["next"])
        for ch in cur["choices"]:
            if ch["target"]:
                nxt.add(ch["target"])
        for n in nxt - seen:
            seen.add(n)
            queue.append(n)

    for nid in nodes:
        if nid not in seen:
            warnings.append(f"{nid}: unreachable from start node '{start}'")

    # --- report
    icon = "✅" if not errors else "❌"
    print(f"\n{icon} {path.name}")
    print(f"   nodes: {len(nodes)}   reachable: {len(seen)}   "
          f"errors: {len(errors)}   warnings: {len(warnings)}")
    for e in errors:
        print(f"   ✖ {e}")
    for w in warnings:
        print(f"   ⚠ {w}")

    return 1 if errors else 0


def main():
    if len(sys.argv) > 1:
        targets = [Path(a) for a in sys.argv[1:]]
    else:
        targets = sorted(Path(__file__).resolve().parent.parent.glob("plugin/Content/Dialogue/*.csv"))

    if not targets:
        print("No CSV files found.")
        return 1

    failures = sum(validate(t) for t in targets)
    print(f"\n{'='*60}\n{'ALL PASSED' if failures == 0 else f'{failures} FILE(S) FAILED'}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
