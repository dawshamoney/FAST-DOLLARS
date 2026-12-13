# Resume exactly where the player left

```cpp
UDialogueSaveGame* Save = UDialogueSaveGame::LoadFromSlot("Slot1");
if (Save && Save->State.Asset.IsValid())
{
    Runner->RestoreState(Save->State);
}
```

`RestoreState` re-enters the saved node, re-evaluates its enter conditions, and
re-broadcasts `OnLineShown` — so the UI rebuilds itself with no extra code.

**If the asset is loaded fresh** (it will be, after a restart), fix up the weak pointer
before restoring:

```cpp
Save->State.Asset = LoadObject<UDialogueAsset>(nullptr, TEXT("/Game/Dialogue/DA_Guard.DA_Guard"));
Runner->RestoreState(Save->State);
```

**Why weak pointers:** a strong `TObjectPtr<UDialogueAsset>` in a save struct would keep
the asset resident for the whole session, even after you unload the chapter.
