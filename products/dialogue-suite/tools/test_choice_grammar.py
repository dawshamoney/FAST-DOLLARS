#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Choice-grammar conformance test
===============================

The CSV writer/importer is the feature buyers actually depend on, so its parser is
pinned by a table of tricky inputs. This mirrors the rules implemented in
`DialogueSuite::ParseChoice` (C++, Private/DialogueImportExport.cpp) line for line.

Run:
    python3 tools/test_choice_grammar.py

Exit 0 = the grammar behaves as documented. Exit 1 = the docs and the code disagree,
which is the failure mode that produces broken customer scripts.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from test_csv_roundtrip import parse_choices  # noqa: E402


# (raw choices cell, expected list of (id, text, target, [(key, op, value)]))
CASES = [
    # --- the documented happy path
    ("c1=Hello>N_2",
     [("c1", "Hello", "N_2", [])]),

    ("c1=Hello>N_2?rep>=5",
     [("c1", "Hello", "N_2", [("rep", ">=", 5.0)])]),

    ("c1=Hello>N_2?rep>=5;hasKey",
     [("c1", "Hello", "N_2", [("rep", ">=", 5.0), ("hasKey", "set", None)])]),

    # --- two choices
    ("c1=Yes>N_2|c2=No>N_3",
     [("c1", "Yes", "N_2", []), ("c2", "No", "N_3", [])]),

    ("c1=Yes>N_2?gold>=10|c2=No>N_3",
     [("c1", "Yes", "N_2", [("gold", ">=", 10.0)]), ("c2", "No", "N_3", [])]),

    # --- text containing the delimiters (the cases that break naive parsers)
    ("c1=Why are you here?>N_2",
     [("c1", "Why are you here?", "N_2", [])]),

    ("c1=Why are you here?>N_2?rep>=5",
     [("c1", "Why are you here?", "N_2", [("rep", ">=", 5.0)])]),

    ("c1=ATK > 50? No.>N_2",
     [("c1", "ATK > 50? No.", "N_2", [])]),

    ("c1=ATK > 50? No.>N_2?str>=3",
     [("c1", "ATK > 50? No.", "N_2", [("str", ">=", 3.0)])]),

    ("c1=a=b>N_2",
     [("c1", "a=b", "N_2", [])]),

    # --- trailing '?' means "no conditions", not "condition list"
    ("c1=Leave>N_2?",
     [("c1", "Leave", "N_2", [])]),

    ("c1=Leave>N_2?|c2=Stay>N_3",
     [("c1", "Leave", "N_2", []), ("c2", "Stay", "N_3", [])]),

    # --- numeric edge cases
    ("c1=Go>N_2?rep<=-10",
     [("c1", "Go", "N_2", [("rep", "<=", -10.0)])]),

    ("c1=Go>N_2?gold>=10.5",
     [("c1", "Go", "N_2", [("gold", ">=", 10.5)])]),

    # --- flag forms
    ("c1=Go>N_2?set:HasKey",
     [("c1", "Go", "N_2", [("HasKey", "set", None)])]),

    # --- empty target ends the conversation
    ("c1=Goodbye>",
     [("c1", "Goodbye", "", [])]),

    ("c1=Goodbye>?rep>=1",
     [("c1", "Goodbye", "", [("rep", ">=", 1.0)])]),
]


def normalise(cond):
    key, op, val = cond
    return (key, op, val)


def run() -> int:
    failures = 0

    for raw, expected in CASES:
        got = parse_choices(raw)
        got_simple = [
            (c["id"], c["text"], c["target"], [normalise(x) for x in c["conditions"]])
            for c in got
        ]

        if got_simple != expected:
            failures += 1
            print(f"  FAIL  {raw!r}")
            print(f"        expected {expected}")
            print(f"        got      {got_simple}")
        else:
            print(f"  ok    {raw!r}")

    print()
    print(f"{len(CASES) - failures}/{len(CASES)} grammar cases pass")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(run())
