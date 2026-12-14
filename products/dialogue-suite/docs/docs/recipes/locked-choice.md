# Show a greyed option with a hint

A hidden option is a missed goalpost. A greyed one tells the player what to work for.

On the choice:

| Field | Value |
|---|---|
| Conditions | `HasSilverTongue` is set |
| Show When Locked | ✅ |
| Locked Hint | `Requires: Silver Tongue` |

The UI receives it as a disabled row with the hint appended:

```
[ Let me pass, sergeant.   (Requires: Silver Tongue) ]   ← grey, not clickable
```

`UDialogueWidgetBase` handles this automatically when **Show Locked Choices** is on.
If you built your own widget, call `Runner->GetAllChoices()` for the full list and
`Runner->GetAvailableChoices()` for the enabled subset, then compare by `ChoiceId`.

**Design note:** use locked hints for *character progression* gates. Use hidden options
for *narrative* reveals — you do not want to spoil a late-game twist with a greyed row.
