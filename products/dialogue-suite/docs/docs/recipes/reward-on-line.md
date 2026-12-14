# Give an item when a line is shown

Set the node's **On Enter Event** — it fires when the node becomes current, before the
player reads it (so the item appears as the line is delivered, which is usually what
you want).

```csv
N_Gift,Line,Merchant,"Take this. You'll need it.",N_Thanks,GrantMap,,,
```

For *after* the line is dismissed, put the event on the next node's `OnEnterEvent`.

**Timing rule of thumb:** the reward should land on the beat the player is reading, not
on the click that dismisses it. Rewards that appear after "OK" feel broken.
