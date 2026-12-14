#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generates the Fab media gallery images.

Fab requires gallery images at >= 1920x1080, under 3 MB each. This script renders
them with a pure-stdlib rasteriser (no PIL in the sandbox), so the gallery can be
regenerated and versioned like any other asset.

IMPORTANT: these are *design mockups* of the plugin's UI, drawn from the same strings
the plugin uses. They are honest illustrations of the interface, not engine captures.
Replace them with real 1920x1080 editor screenshots before publishing — Fab reviewers
compare the gallery against the product, and a mismatch is a rejection reason.

    python3 tools/make_screenshots.py

Output: listing/media/*.png
"""

import math
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "listing" / "media"
W, H = 1920, 1080

# ---------------------------------------------------------------------------- font
# 5x7 bitmap font, enough for headlines and UI chrome. Deliberately tiny.
GLYPHS = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
    " ": ["00000"] * 7,
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    ",": ["00000", "00000", "00000", "00000", "01100", "01100", "01000"],
    ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
    "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
    "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
    ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
    "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
    "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
    "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
    "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
    ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
    "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
    "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
    "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
    ";": ["00000", "01100", "01100", "00000", "01100", "01100", "01000"],
    "%": ["11001", "11010", "00100", "01000", "10110", "00110", "00000"],
    "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
    "'": ["00100", "00100", "00000", "00000", "00000", "00000", "00000"],
    "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
    '"': ["01100", "01100", "01000", "00000", "00000", "00000", "00000"],
    "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
}


class Canvas:
    def __init__(self, w, h, bg=(0, 0, 0)):
        self.w, self.h = w, h
        self.px = bytearray(bg * (w * h))

    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            i = (y * self.w + x) * 3
            self.px[i:i + 3] = bytes(c)

    def blend(self, x, y, c, a=1.0):
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        i = (y * self.w + x) * 3
        for k in range(3):
            self.px[i + k] = int(self.px[i + k] * (1 - a) + c[k] * a)

    def rect(self, x0, y0, x1, y1, c, a=1.0):
        for y in range(max(0, int(y0)), min(self.h, int(y1))):
            base = y * self.w
            for x in range(max(0, int(x0)), min(self.w, int(x1))):
                if a >= 1.0:
                    i = (base + x) * 3
                    self.px[i:i + 3] = bytes(c)
                else:
                    self.blend(x, y, c, a)

    def rounded(self, x0, y0, x1, y1, r, c, a=1.0):
        for y in range(int(y0), int(y1)):
            dy = 0
            if y < y0 + r:
                dy = (y0 + r) - y
            elif y > y1 - r:
                dy = y - (y1 - r)
            inset = int(r - math.sqrt(max(0.0, r * r - dy * dy))) if dy else 0
            self.rect(x0 + inset, y, x1 - inset, y + 1, c, a)

    def line(self, x0, y0, x1, y1, c, w=2):
        steps = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for s in range(steps + 1):
            t = s / steps
            x = int(x0 + (x1 - x0) * t)
            y = int(y0 + (y1 - y0) * t)
            self.rect(x - w // 2, y - w // 2, x + w // 2 + 1, y + w // 2 + 1, c)

    def grad_v(self, x0, y0, x1, y1, top, bottom):
        for y in range(int(y0), int(y1)):
            t = (y - y0) / max(1.0, (y1 - y0))
            c = tuple(int(top[k] + (bottom[k] - top[k]) * t) for k in range(3))
            self.rect(x0, y, x1, y + 1, c)

    def triangle(self, x, y, size, c, direction="right"):
        for i in range(int(size)):
            if direction == "right":
                self.rect(x + i, y - i, x + i + 1, y + i, c)
            else:
                self.rect(x + i, y - (size - i), x + i + 1, y + (size - i), c)

    def text(self, s, x, y, scale=3, c=(255, 255, 255), spacing=1):
        cx = x
        for ch in s.upper():
            g = GLYPHS.get(ch, GLYPHS["?"])
            for gy, row in enumerate(g):
                for gx, bit in enumerate(row):
                    if bit == "1":
                        self.rect(cx + gx * scale, y + gy * scale,
                                  cx + (gx + 1) * scale, y + (gy + 1) * scale, c)
            cx += (5 + spacing) * scale
        return cx

    def text_w(self, s, scale=3, spacing=1):
        return len(s) * (5 + spacing) * scale

    def save(self, path):
        raw = b"".join(b"\x00" + bytes(self.px[y * self.w * 3:(y + 1) * self.w * 3])
                       for y in range(self.h))

        def chunk(tag, data):
            return (struct.pack(">I", len(data)) + tag + data +
                    struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))

        png = (b"\x89PNG\r\n\x1a\n"
               + chunk(b"IHDR", struct.pack(">IIBBBBB", self.w, self.h, 8, 2, 0, 0, 0))
               + chunk(b"IDAT", zlib.compress(raw, 9))
               + chunk(b"IEND", b""))
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(png)
        return len(png)


# ---------------------------------------------------------------------------- theme
BG_TOP = (13, 14, 20)
BG_BOT = (6, 7, 10)
PANEL = (22, 24, 32)
PANEL_2 = (30, 33, 43)
ACCENT = (255, 176, 59)
ACCENT_2 = (94, 176, 255)
TEXT = (236, 238, 244)
MUTED = (140, 146, 162)
GREEN = (110, 214, 140)
RED = (232, 106, 106)


def base(title, subtitle):
    c = Canvas(W, H, BG_TOP)
    c.grad_v(0, 0, W, H, BG_TOP, BG_BOT)
    # subtle grid
    for x in range(0, W, 60):
        c.rect(x, 0, x + 1, H, (255, 255, 255), 0.02)
    for y in range(0, H, 60):
        c.rect(0, y, W, y + 1, (255, 255, 255), 0.02)
    # accent bar
    c.rect(0, 0, W, 6, ACCENT)
    c.text("DIALOGUE SUITE PRO", 80, 60, 3, ACCENT)
    tag = "DESIGN SLIDE"
    c.text(tag, W - 80 - c.text_w(tag, 2), 62, 2, (72, 76, 90))
    if subtitle:
        c.text(subtitle, 80, 104, 2, MUTED)
    return c


def dialogue_box(c, x, y, w, h, speaker, lines, choices=None, rtl=False):
    c.rounded(x, y, x + w, y + h, 18, PANEL, 0.96)
    c.rect(x, y + h - 3, x + w, y + h, ACCENT, 0.85)

    if rtl:
        c.text(speaker, x + w - 60 - c.text_w(speaker, 3), y + 40, 3, ACCENT)
    else:
        c.text(speaker, x + 60, y + 40, 3, ACCENT)

    ly = y + 110
    for ln in lines:
        if rtl:
            c.text(ln, x + w - 60 - c.text_w(ln, 3), ly, 3, TEXT)
        else:
            c.text(ln, x + 60, ly, 3, TEXT)
        ly += 52

    if choices:
        cy = ly + 30
        for i, (num, label, state) in enumerate(choices):
            col = MUTED if state == "locked" else TEXT
            bg = PANEL_2 if state != "locked" else (26, 27, 33)
            c.rounded(x + 50, cy, x + w - 50, cy + 66, 10, bg)
            if state == "locked":
                c.rect(x + 50, cy, x + 56, cy + 66, (60, 62, 72))
            else:
                c.rect(x + 50, cy, x + 56, cy + 66, ACCENT_2)

            ix = x + 90 if not rtl else x + w - 90 - c.text_w(f"{num}  {label}", 3)
            c.text(f"{num}  {label}", ix, cy + 22, 3, col)
            cy += 78


# ---------------------------------------------------------------------------- shots
def shot_01():
    """Hero: headline plus the in-game dialogue."""
    c = base("Branching dialogue for Unreal Engine 5", "WITH ARABIC AND RTL SUPPORT")

    # Headline
    c.text("DIALOGUE THAT SHIPS", 80, 180, 7, TEXT)
    c.text("IN ARABIC TOO.", 80, 300, 7, ACCENT)
    c.text("BRANCHING FLOW. CONDITIONS. SAVE AND RESUME. CSV PIPELINE. AND THE RTL MODULE", 80, 430, 2, MUTED)
    c.text("NOBODY ELSE PUTS ON FAB.", 80, 462, 2, MUTED)

    # feature chips
    chips = ["5 MIN SETUP", "NO ENGINE CHANGES", "ZERO TICKING", "30 RECIPES"]
    x = 80
    for chip in chips:
        w = c.text_w(chip, 2) + 40
        c.rounded(x, 520, x + w, 570, 24, PANEL_2)
        c.rect(x, 520, x + w, 523, ACCENT_2, 0.8)
        c.text(chip, x + 20, 536, 2, TEXT)
        x += w + 16

    dialogue_box(c, 260, 600, 1400, 450, "GUARD",
                 ["HALT. THIS BRIDGE IS CLOSED AFTER SUNDOWN."],
                 [("1", "JUST PASSING THROUGH.", "open"),
                  ("2", "MAYBE THIS GOLD CHANGES YOUR MIND.", "open"),
                  ("3", "LET ME PASS. I HAVE THE SEAL. (REQUIRES: SEAL)", "locked")])
    return c, "01-hero.png"


def shot_02():
    """
    RTL explainer. No Arabic glyphs are drawn: the sandbox has no Arabic font, and
    faking Arabic text in a store image would be dishonest. The slide teaches the
    algorithm with labelled runs instead, which is what a buyer actually needs to
    evaluate the feature.
    """
    c = base("ARABIC, HEBREW, PERSIAN, URDU", "THE RTL MODULE NOBODY ELSE PUTS ON FAB")

    c.text("THE LINE A WRITER TYPES (LOGICAL ORDER)", 100, 180, 2, MUTED)
    c.rounded(100, 215, 1820, 300, 10, PANEL)
    runs_logical = [("ARABIC", 260, ACCENT), ("LATIN", 220, ACCENT_2),
                    ("ARABIC", 200, ACCENT), ("NUMBER", 200, ACCENT_2),
                    ("ARABIC", 180, ACCENT)]
    x = 130
    for label, w, col in runs_logical:
        c.rounded(x, 233, x + w, 283, 6, PANEL_2)
        c.rect(x, 233, x + 5, 283, col)
        c.text(label, x + 22, 250, 2, col)
        x += w + 12

    # what a naive renderer does
    c.text("WHAT A NAIVE RENDERER DOES: REVERSE THE WHOLE STRING", 100, 350, 2, RED)
    c.rounded(100, 385, 1820, 470, 10, (32, 22, 24))
    rev = [("ARABIC", 180, RED), ("NUMBER", 200, RED), ("ARABIC", 200, RED),
           ("LATIN", 220, RED), ("ARABIC", 260, RED)]
    x = 130
    for label, w, col in rev:
        c.rounded(x, 403, x + w, 453, 6, (48, 30, 32))
        c.text(label, x + 22, 420, 2, col)
        x += w + 12
    c.text("THE LATIN BRAND NAME NOW READS BACKWARDS. 50% BECOMES %50.", 130, 486, 2, (214, 130, 130))

    # what the module does
    c.text("WHAT DIALOGUE SUITE PRO DOES: REORDER RUNS, NOT GLYPHS", 100, 560, 2, GREEN)
    c.rounded(100, 595, 1820, 690, 10, (18, 30, 22))
    ordered = [("ARABIC", 180, GREEN, "R"), ("NUMBER", 200, ACCENT_2, "L"),
               ("ARABIC", 200, GREEN, "R"), ("LATIN", 220, ACCENT_2, "L"),
               ("ARABIC", 260, GREEN, "R")]
    total_w = sum(w for _, w, _, _ in ordered) + 12 * (len(ordered) - 1)
    x = 130 + (1690 - total_w)          # right-aligned inside the panel
    for label, w, col, d in ordered:    # drawn left-to-right, but the *order* of the
        c.rounded(x, 613, x + w, 663, 6, PANEL_2)   # runs models the reordered result
        c.rect(x, 613, x + w, 618, col)
        c.text(label, x + 22, 630, 2, col)
        c.text(d, x + w - 26, 630, 2, col)
        x += w + 12

    y = 730
    for head, body in [
        ("RUN ORDER", "RTL runs are reversed as blocks; each Latin and number run keeps its internal order."),
        ("PUNCTUATION", "Paired brackets mirror; trailing punctuation moves to the visual left."),
        ("FALLBACK", "If your renderer already implements the Unicode Bidi Algorithm, ship isolates instead."),
    ]:
        c.text(head, 100, y, 3, ACCENT)
        c.text(body, 100, y + 38, 2, TEXT)
        y += 96

    c.text("PER NODE FORCERTL OVERRIDES THE HEURISTIC. CULTURE COVERAGE: AR HE FA UR PS SD YI UG KU.",
           100, 1016, 2, MUTED)
    return c, "02-rtl-explainer.png"


def shot_03():
    """CSV pipeline."""
    c = base("WRITERS WORK IN A SPREADSHEET. NOT IN THE EDITOR.", "CSV IN. CSV OUT. ROUND TRIP SAFE.")

    # --- spreadsheet
    c.rounded(80, 190, 940, 760, 14, PANEL)
    c.rect(80, 190, 940, 250, (38, 42, 54))
    cols = [("NODE ID", 100), ("TYPE", 270), ("TEXT", 400), ("NEXT", 760)]
    for col, x in cols:
        c.text(col, x, 208, 2, ACCENT)
    rows = [
        ("N_START", "LINE", "HALT. THIS BRIDGE IS...", "N_ASK"),
        ("N_ASK", "CHOICE", "STATE YOUR BUSINESS.", "-"),
        ("N_PASS", "LINE", "THEN WALK IN THE DARK.", "N_END"),
        ("N_BRIBE", "LINE", "I DID NOT SEE ANYONE.", "N_OPEN"),
        ("N_OPEN", "EVENT", "-", "N_END"),
        ("N_THREAT", "LINE", "NOT THE FIRST TO TRY.", "N_END"),
    ]
    y = 278
    for i, r in enumerate(rows):
        if i % 2 == 0:
            c.rect(90, y - 8, 930, y + 44, (255, 255, 255), 0.03)
        for (col, x), val in zip(cols, r):
            colour = MUTED if val == "-" else TEXT
            if col == "TYPE" and val == "CHOICE":
                colour = ACCENT
            if col == "TYPE" and val == "EVENT":
                colour = ACCENT_2
            c.text(val, x, y, 2, colour)
        y += 62

    # --- arrow
    c.line(952, 440, 1030, 440, ACCENT, 5)
    c.triangle(1030, 440, 16, ACCENT)
    c.text("IMPORT", 950, 470, 2, ACCENT)

    # --- asset
    c.rounded(1060, 190, 1840, 760, 14, PANEL)
    c.rect(1060, 190, 1840, 250, (38, 42, 54))
    c.text("DIALOGUE ASSET", 1080, 208, 2, ACCENT_2)
    c.text("VALIDATED", 1600, 208, 2, GREEN)

    y = 278
    for nid, ntype in [("N_START", "LINE"), ("N_ASK", "CHOICE"), ("N_PASS", "LINE"),
                       ("N_BRIBE", "LINE"), ("N_OPEN", "EVENT"), ("N_THREAT", "LINE")]:
        c.rounded(1080, y - 10, 1820, y + 46, 8, PANEL_2)
        c.rect(1080, y - 10, 1085, y + 46, GREEN)
        c.text(nid, 1105, y, 2, TEXT)
        col = ACCENT if ntype == "CHOICE" else (ACCENT_2 if ntype == "EVENT" else MUTED)
        c.text(ntype, 1310, y, 2, col)
        c.text("OK", 1770, y, 2, GREEN)
        y += 78

    c.text("EXPORT CSV  ->  EDIT IN EXCEL  ->  IMPORT CSV", 80, 830, 3, ACCENT)
    c.text("IMPORT IS NON DESTRUCTIVE: A FILE WITH ERRORS LEAVES YOUR ASSET UNTOUCHED.", 80, 890, 2, MUTED)
    c.text("THE OFFLINE VALIDATOR SHIPS WITH THE PLUGIN, SO CI CATCHES A BROKEN SCRIPT BEFORE A PLAYER DOES.",
           80, 925, 2, MUTED)
    return c, "03-csv-workflow.png"


def shot_04():
    """Conditions and locking."""
    c = base("CONDITIONS THAT READ LIKE THE DESIGN DOC", "REPUTATION. FLAGS. ITEMS. LOCKED CHOICES.")
    c.rounded(100, 190, 900, 900, 16, PANEL)
    c.text("CHOICE GRAMMAR", 140, 230, 3, ACCENT)
    code = [
        "C_REASON=JUST PASSING>N_PASS",
        "C_HELP=NEED HELP?>N_HELP?REP<=-10",
        "C_BRIBE=BRIBE HIM>N_BRIBE?GOLD>=50",
        "C_SEAL=SHOW THE SEAL>N_SEAL?HASSEAL",
    ]
    y = 300
    for ln in code:
        c.text(ln, 140, y, 2, (200, 220, 255))
        y += 44

    c.text("PARTS", 140, 520, 3, ACCENT)
    y = 570
    for a, b in [("C_SEAL", "STABLE CHOICE ID, SAVED IN SAVE GAMES"),
                 ("SHOW THE SEAL", "DISPLAY TEXT"),
                 (">N_SEAL", "TARGET NODE"),
                 ("?HASSEAL", "CONDITION: FLAG IS SET")]:
        c.rect(140, y + 6, 150, y + 16, ACCENT_2)
        c.text(a, 170, y, 2, TEXT)
        c.text(b, 400, y, 2, MUTED)
        y += 54

    dialogue_box(c, 960, 190, 860, 700, "GUARD", ["STATE YOUR BUSINESS."],
                 [("1", "JUST PASSING THROUGH.", "open"),
                  ("2", "SOMEONE NEEDS HELP OVER THERE.", "open"),
                  ("3", "LET ME PASS. I HAVE THE SEAL.", "locked"),
                  ("4", "MOVE ASIDE OR I MOVE YOU.", "open")])
    c.text("ROW 3 IS GREYED OUT, NOT HIDDEN: THE PLAYER SEES THE GOALPOST.", 960, 920, 2, MUTED)
    return c, "04-conditions.png"


def shot_05():
    """Save/resume."""
    c = base("SAVE MID CONVERSATION. RESUME EXACTLY.", "ONE PLAIN STRUCT. ZERO CUSTOM SERIALISATION.")
    c.rounded(100, 190, 1820, 560, 16, PANEL)
    c.rect(100, 190, 1820, 250, (38, 42, 54))
    c.text("FDIALOGUERUNTIMESTATE", 130, 208, 2, ACCENT)
    rows = [
        ("ASSET", "TWeakObjectPtr<UDialogueAsset>", "LOADED ON RESTORE"),
        ("CURRENTNODEID", "FName", "N_ASK"),
        ("VISITEDNODES", "TArray<FName>", "9 ENTRIES"),
        ("PICKEDCHOICES", "TSet<FName>", "2 ENTRIES"),
        ("VARIABLES", "TMap<FName,float>", "GOLD=47, REP=3"),
        ("FLAGS", "TSet<FName>", "HASSEAL, METGUARD"),
    ]
    y = 268
    for a, b, d in rows:
        c.text(a, 130, y, 2, TEXT)
        c.text(b, 480, y, 2, ACCENT_2)
        c.text(d, 1080, y, 2, MUTED)
        y += 46

    c.text("SAVE", 100, 620, 4, GREEN)
    c.text("UDIALOGUESAVEGAME::SAVETOSLOT(RUNNER->GETRUNTIMESTATE(), \"SLOT1\");", 100, 680, 2, TEXT)
    c.text("LOAD", 100, 760, 4, ACCENT_2)
    c.text("RUNNER->RESTORESTATE(SAVE->STATE);  // RE ENTERS THE NODE AND REBUILDS THE UI", 100, 820, 2, TEXT)

    c.rounded(1240, 620, 1820, 940, 16, PANEL)
    c.text("WHY IT IS TINY", 1280, 660, 3, ACCENT)
    for i, t in enumerate(["NO POINTERS IN THE STRUCT",
                           "NO CUSTOM SERIALISATION",
                           "UNDER 4 KB FOR 500 LINES",
                           "DROPS INTO ANY USaveGame"]):
        c.text("*", 1280, 730 + i * 46, 3, GREEN)
        c.text(t, 1320, 730 + i * 46, 2, TEXT)
    return c, "05-save-resume.png"


def shot_06():
    """Architecture."""
    c = base("BUILT LIKE A TOOL, NOT A DEMO", "TWO MODULES. NO ENGINE MODIFICATIONS. ZERO TICKING.")
    boxes = [
        (200, 300, "UDIALOGUEASSET", "READ ONLY AT RUNTIME\nSHARED BY EVERY NPC", ACCENT_2),
        (700, 300, "UDIALOGUERUNNER", "FLOW + GATES + EVENTS\nONE PER PLAYER", ACCENT),
        (1200, 300, "YOUR WIDGET", "SPEAKER / LINE / CHOICES\nYOU OWN THE LOOK", GREEN),
    ]
    for x, y, title, sub, col in boxes:
        c.rounded(x, y, x + 420, y + 240, 16, PANEL)
        c.rect(x, y, x + 420, y + 6, col)
        c.text(title, x + 30, y + 40, 2, col)
        for i, line in enumerate(sub.split("\n")):
            c.text(line, x + 30, y + 110 + i * 34, 2, TEXT)

    for x in (630, 1130):
        c.line(x, 420, x + 52, 420, MUTED, 4)
        c.triangle(x + 52, 420, 12, MUTED)

    c.rounded(200, 620, 1620, 900, 16, PANEL)
    c.text("WHAT IS DELIBERATELY MISSING", 240, 660, 3, ACCENT)
    for i, t in enumerate([
        "NO TICK. THE RUNNER IS EVENT DRIVEN, SO IT COSTS NOTHING WHEN NOBODY IS TALKING.",
        "NO ENGINE SOURCE CHANGES. DROP THE FOLDER IN PLUGINS AND ENABLE IT.",
        "NO REQUIRED PYTHON, NO EXTRA THIRD PARTY PLUGINS, NO CONTENT DEPENDENCIES.",
        "NO THEME SYSTEM TO FIGHT: STATE AND FLOW HERE, LOOK AND FEEL THERE.",
    ]):
        c.text("*", 240, 730 + i * 44, 3, GREEN)
        c.text(t, 280, 730 + i * 44, 2, TEXT)
    return c, "06-architecture.png"


def main():
    shots = [shot_01, shot_02, shot_03, shot_04, shot_05, shot_06]
    total = 0
    for fn in shots:
        canvas, name = fn()
        size = canvas.save(OUT / name)
        total += size
        print(f"  {name:<28} {canvas.w}x{canvas.h}  {size/1024:7.1f} KB")
    print(f"\n{len(shots)} images, {total/1024/1024:.2f} MB total")
    print(f"output: {OUT}")


if __name__ == "__main__":
    main()
