# Recipes

30 problems, 30 answers. Each is short enough to paste.

---

## Getting started

| # | Problem | Recipe |
|---|---|---|
| 1 | Start a conversation from an overlap | [Trigger on NPC](trigger-on-npc.md) |
| 2 | Show dialogue only after the player presses a key | [Input-driven start](input-start.md) |
| 3 | Keep the player from moving while talking | [Lock movement](lock-movement.md) |
| 4 | Close the UI when the conversation ends | [Auto-close](auto-close.md) |

## Choices and conditions

| # | Problem | Recipe |
|---|---|---|
| 5 | Hide an option until the player has an item | [Item gate](item-gate.md) |
| 6 | Show a greyed option with a hint | [Locked choice](locked-choice.md) |
| 7 | Give different options to different classes | [Class gate](class-gate.md) |
| 8 | Cost gold when an option is chosen | [Pay on choice](pay-on-choice.md) |
| 9 | Gate a whole conversation, not just one line | [Enter conditions](enter-conditions.md) |

## Gameplay glue

| # | Problem | Recipe |
|---|---|---|
| 10 | Open a door at the end of a conversation | [Event node](event-node.md) |
| 11 | Give an item when a line is shown | [Reward on line](reward-on-line.md) |
| 12 | Start combat from a choice | [Start combat](start-combat.md) |
| 13 | Play a sound on every new line | [Voice over](voice-over.md) |
| 14 | Pause the game during dialogue | [Pause during dialogue](pause-dialogue.md) |

## Saving

| # | Problem | Recipe |
|---|---|---|
| 15 | Save mid-conversation | [Save state](save-state.md) |
| 16 | Resume exactly where the player left | [Resume](resume.md) |
| 17 | Remember which lines were already heard | [Seen lines](seen-lines.md) |
| 18 | Show only unseen lines on a second visit | [Skip seen](skip-seen.md) |

## UI

| # | Problem | Recipe |
|---|---|---|
| 19 | Use my own dialogue widget | [Custom widget](custom-widget.md) |
| 20 | Typewriter effect | [Typewriter](typewriter.md) |
| 21 | Auto-advance after N seconds | [Auto advance](auto-advance.md) |
| 22 | Show a portrait per speaker | [Portraits](portraits.md) |
| 23 | Skip-all button | [Skip all](skip-all.md) |

## Localization

| # | Problem | Recipe |
|---|---|---|
| 24 | Switch language at runtime | [Runtime language](runtime-language.md) |
| 25 | Right-align everything in Arabic | [RTL alignment](rtl-alignment.md) |
| 26 | Arabic font shows boxes | [Arabic font](arabic-font.md) |
| 27 | Numbers appear reversed in Arabic | [Bidi numbers](bidi-numbers.md) |

## Production

| # | Problem | Recipe |
|---|---|---|
| 28 | Validate every dialogue in CI | [CI validation](ci-validation.md) |
| 29 | Export all dialogues to CSV in one go | [Bulk export](bulk-export.md) |
| 30 | Track which choices players actually pick | [Analytics](analytics.md) |

---

## The three recipes people need most

If you only read three, read these: **[Item gate](item-gate.md)**,
**[Save state](save-state.md)**, and **[Custom widget](custom-widget.md)**.

They cover the three questions that make a dialogue system usable in a real project:
*how do choices depend on the world*, *how do I not lose progress*, and *how do I make
it look like my game*.
