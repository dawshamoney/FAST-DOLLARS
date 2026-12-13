# Open a door at the end of a conversation

Use an **Event** node between the last line and the end:

```csv
N_Bye,Line,Guard,"Go on, then.",N_Unlock,,,,
N_Unlock,Event,,,N_End,OpenBridge,,,
N_End,End,,,,,,
```

Bind the event:

```cpp
Runner->OnDialogueEvent.AddDynamic(this, &AMyController::HandleDialogueEvent);

void AMyController::HandleDialogueEvent(FName EventName)
{
    if (EventName == "OpenBridge") { Bridge->Unlock(); }
    if (EventName == "StartCombat") { Combat->Begin(); }
    if (EventName == "GiveGold")    { Inventory->AddGold(50); }
}
```

**Why a node and not code after `Advance()`:** the event lives in the dialogue data, so
writers can add, remove, and reorder consequences without touching C++. That is the
whole point of a data-driven system.
