# Start combat from a choice

```csv
N_Threat,Line,Guard,"You would not be the first to try.",N_Fight,,,,
N_Fight,End,,,,,,
```

Put `StartCombat` on the choice's **On Picked Event** or the node's **On Enter Event**:

```cpp
if (EventName == "StartCombat")
{
    StopDialogueCleanly();      // close UI first
    CombatDirector->BeginEncounter(EncounterId);
}
```

**Order matters.** Close the dialogue UI before starting combat, or the player's first
combat input goes to the dialogue widget's "advance" handler and they punch the air
instead of swinging.
