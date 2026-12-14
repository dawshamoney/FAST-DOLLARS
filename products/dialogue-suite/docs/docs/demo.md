# Try it in three minutes

The plugin ships a **runnable demo written in C++**. There is no demo map to open,
no Widget Blueprint to wire up, and no content assets to import first.

---

## Run it

```
1. File  ->  New Level  ->  Empty Level
2. World Settings  ->  GameMode Override  ->  Dialogue Demo Game Mode
3. Play
```

Two NPCs appear in front of the player start:

| | What it shows |
|---|---|
| Straight ahead | English demo — four choices, one of them locked |
| To the right | Arabic demo — full RTL, including a mixed Latin/number line |

Walk into either one. The conversation starts, **Space** advances, **1-4** picks a choice.

## Add it to a level you already have

Place Actors → search **Dialogue Demo NPC** → drop it in → Play → walk into it.

---

## What the demo proves

```
N_Start -> N_Ask -> 4 choices -> N_Pass / N_Help / N_Bribe / N_Seal -> N_End
                                                     -> N_BridgeOpen (Event)
```

**A numeric condition.** `c_bribe` requires `Gold >= 50`. The demo sets Gold to 50 on
start, so the choice is available.

**A flag condition, shown locked.** `c_seal` requires the `HasSilverTongue` flag. The
flag is set to `false`, so the row appears **greyed out with a hint** rather than
disappearing:

```
3   Let me pass. I have the seal.   (Requires: the guard's seal)
```

That is the difference between a dialogue system and a dialogue system that respects
design: the player sees the goalpost instead of wondering what they missed.

**An event in the middle.** Picking the bribe routes through an `Event` node named
`GiveGold`, which the demo handles by zeroing the Gold variable and logging.

**Arabic.** `bUseArabicDemo = true` swaps in a full RTL scenario, including a line where
`50%` sits inside an Arabic sentence — the bidi case that naive renderers turn into
`%50`.

---

## Where it lives

```
DialogueSuite/
└── Source/DialogueSuite/
    ├── Public/DialogueDemoNPC.h
    └── Private/DialogueDemoNPC.cpp
```

It compiles with the plugin. Nothing to enable.

The demo leaves `SpeakerPortrait` and `VoiceOver` empty on purpose, so the code path
that handles a node with no portrait is exercised too — and so the demo needs no images.

---

## Want a designed map instead?

Open any Empty Level, set **Dialogue Demo Game Mode**, and place your own triggers and
widgets for a screenshot-ready scene. That is a presentation choice, not a requirement:
the demo works before you do any of it.
