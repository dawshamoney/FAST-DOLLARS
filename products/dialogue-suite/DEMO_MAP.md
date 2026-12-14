# Demo map — build sheet

Fab reviewers open a plugin like this and spend about five minutes on it. If there is
no map to open, those five minutes go into guessing, and guessing turns into a rejection
or a support ticket. This sheet is the difference between "nice plugin" and "I can see
it working".

**Time to build: 40–60 minutes.** Everything below is Unreal-only, no modelling.

The map must ship inside the plugin at:

```
DialogueSuite/Content/DialogueSuite/Maps/L_DialogueSuiteDemo
```

---

## What the reviewer must be able to do in under 60 seconds

1. Press Play.
2. Walk to a guard.
3. See dialogue with a portrait.
4. See choices appear, including one **locked** with a hint.
5. Pick a choice and watch a flag change.
6. See Arabic text render right-aligned with correct bidi.

If any of those six needs a manual step ("open this asset and press a button"), fix the
map instead of writing a note.

---

## Step 1 — the level

Use **Basic** from the New Level menu. Keep the default floor, a Player Start, and a
Directional Light. Delete nothing else.

Rename it `L_DialogueSuiteDemo` and save it to
`Content/DialogueSuite/Maps/`.

**Lighting:** set the Directional Light to *Movable* and add a Sky Light. Static lighting
in a demo map that a buyer opens on a different machine reads as broken.

---

## Step 2 — the runner

In `BP_DialogueDemoController` (parent: `PlayerController`):

1. Add component **Dialogue Runner**.
2. Set `bStrictConditions = true`.
3. In `BeginPlay`, call **Set Flag** `HasSilverTongue` = `false` and
   **Set Variable** `PlayerReputation` = `3.0`.

That one flag is what makes the locked choice in the demo *locked*, which is the moment
the reviewer understands the feature.

---

## Step 3 — the widget

Duplicate `WBP_DialogueDemo` (in `Content/DialogueSuite/UI`), parent class
**Dialogue Widget Base**. In the Designer, name the widgets:

| Name | Type |
|---|---|
| `SpeakerText` | Text Block |
| `LineText` | Text Block |
| `PortraitImage` | Image |
| `ChoiceContainer` | Vertical Box |

Leave **Auto Bind To Player Controller** on. Do not write any Blueprint for the choices —
the base class builds the rows and handles the locked state.

---

## Step 4 — the guard

Place an actor with a **Box Collision** (200 × 200 × 100) and a capsule-sized trigger.
On `BeginOverlap`, call **Start Dialogue** with `DA_SampleGuard`.

Place it 400 cm in front of the Player Start so the reviewer walks into it immediately.

Set the NPC mesh to anything in the Starter Content (or a capsule). A grey capsule is
fine; an empty actor is not.

---

## Step 5 — the Arabic showcase

Place a second trigger 200 cm to the **right** of the guard, calling **Start Dialogue**
with `DA_SampleArabic`.

Add a Text Render actor above it facing the player with the single word `العربية`.
Use the Noto Naskh Arabic font asset (see `docs/docs/recipes/arabic-font.md`) so the
label itself is correct — a tofu-box label on the Arabic demo is the worst possible
first impression.

---

## Step 6 — the map's own instructions

Add a **Text Render** actor near the Player Start:

```
WASD to walk · E to talk · Space to advance · 1-4 to choose
```

One line. No tutorial panel, no "read the docs first".

---

## Packaging into the plugin

The map, the controller, the widget and the demo dialogue assets must live under
`DialogueSuite/Content/DialogueSuite/`, **not** in a separate project. A plugin ships its
own content; a buyer drops the folder into `Plugins/` and everything appears.

| Asset | Path inside the plugin |
|---|---|
| Demo map | `Content/DialogueSuite/Maps/L_DialogueSuiteDemo` |
| Widget | `Content/DialogueSuite/UI/WBP_DialogueDemo` |
| Controller | `Content/DialogueSuite/Blueprints/BP_DialogueDemoController` |
| Guard | `Content/DialogueSuite/Blueprints/BP_Guard` |
| Data assets | `Content/DialogueSuite/SampleData/DA_SampleGuard`, `DA_SampleArabic` |

The `DA_*` data assets are created by importing the two CSVs in `Content/Dialogue/` —
see `docs/docs/csv.md`. Do that **before** building the map, because the triggers
reference them.

---

## Final check

Open the map on a clean engine install with the plugin enabled, press Play, and do the
six things at the top of this page. Then:

```bash
python3 tools/preflight.py
```

`Content/ ships N .uasset file(s)` should stop warning.
