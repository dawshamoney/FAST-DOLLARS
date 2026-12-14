# Skip lines the player already saw

Add a "skip seen" mode for replays and for second visits to an NPC:

```cpp
bool ARunnerShouldAutoAdvance(UDialogueRunner* Runner)
{
    const FDialogueRuntimeState S = Runner->GetRuntimeState();
    return bSkipSeen && S.VisitedNodes.Contains(S.CurrentNodeId)
        && Runner->GetStatus() == EDialogueStatus::ShowingLine;
}
```

Call `Runner->Advance()` when that returns true, once per frame.

**Guard it:** never auto-advance past a `Choice` node. Choice nodes carry the player's
agency; skipping them turns a replay into a cutscene the player cannot steer.
