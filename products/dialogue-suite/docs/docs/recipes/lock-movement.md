# Stop the player from moving during dialogue

The clean way is to swap the input mapping context, not to disable the pawn.

```cpp
void AMyPlayerController::OnDialogueStarted()
{
    if (UEnhancedInputLocalPlayerSubsystem* Subsystem =
        ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(GetLocalPlayer()))
    {
        Subsystem->RemoveMappingContext(GameplayContext);
        Subsystem->AddMappingContext(DialogueContext, /*Priority*/ 10);
    }
    SetShowMouseCursor(true);
}
```

For the legacy input system, use `SetIgnoreMoveInput(true)` / `SetIgnoreLookInput(true)`.

**Do not** call `DisableInput()` on the controller — that also kills your dialogue UI
input and the "advance" key, and you will spend an hour wondering why.
