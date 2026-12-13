# Save mid-conversation

Everything you need is in one struct:

```cpp
// save
FDialogueRuntimeState State = Runner->GetRuntimeState();
UGameplayStatics::SaveGameToSlot(UDialogueSaveGame::Create(State), "Slot1", 0);

// or the helper, which does exactly that
UDialogueSaveGame::SaveToSlot(Runner->GetRuntimeState(), "Slot1");
```

If your game already has a save object, add the struct as a member — it serializes with
no custom code because it contains no pointers:

```cpp
UPROPERTY()
FDialogueRuntimeState Dialogue;
```

**What is actually saved:** current node, visited nodes, picked choice ids, numeric
variables, and flags. Not the asset pointer — it is weak, and it is restored by
re-passing the asset on load.

**Size:** a 500-line conversation with 40 choices saves in well under 4 KB.
