# Start dialogue on a key press

```cpp
void AMyPlayerController::SetupInputComponent()
{
    Super::SetupInputComponent();

    InputComponent->BindAction("Interact", IE_Pressed, this, &AMyPlayerController::TryInteract);
}

void AMyPlayerController::TryInteract()
{
    if (!Runner) { Runner = FindComponentByClass<UDialogueRunner>(); }

    if (Runner && Runner->IsRunning())
    {
        Runner->Advance();       // space also advances
        return;
    }

    if (AActor* Target = GetFocusedInteractable())
    {
        if (UDialogueAsset* Asset = Target->FindComponentByClass<UDialogueInteractable>()->GetDialogue())
        {
            Runner->StartDialogue(Asset);
        }
    }
}
```

**Why check `IsRunning()` first:** a single interact key that both starts and advances
removes a whole class of "my UI is stuck" bugs. The player presses E to talk and E
again to move on.
