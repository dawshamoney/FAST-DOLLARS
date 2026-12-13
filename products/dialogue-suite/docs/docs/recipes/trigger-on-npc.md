# Trigger a conversation from an NPC overlap

**Goal:** walk up to an NPC, press a key, talk.

**Components you need:** a `Dialogue Runner` on the Player Controller, and an
`UDialogueAsset` assigned to the NPC.

```cpp
// ATriggerActor.h
UPROPERTY(EditAnywhere, Category = "Dialogue")
TObjectPtr<UDialogueAsset> Dialogue;

UPROPERTY(EditAnywhere, Category = "Dialogue")
FKey InteractKey = EKeys::E;
```

```cpp
// ATriggerActor.cpp
void ATriggerActor::BeginPlay()
{
    Super::BeginPlay();
    OnActorBeginOverlap.AddDynamic(this, &ATriggerActor::OnEnter);
    OnActorEndOverlap.AddDynamic(this, &ATriggerActor::OnExit);
}

void ATriggerActor::OnEnter(AActor* Overlapped, AActor* Other)
{
    if (APawn* Pawn = Cast<APawn>(Other))
    {
        if (APlayerController* PC = Cast<APlayerController>(Pawn->GetController()))
        {
            if (UDialogueRunner* Runner = PC->FindComponentByClass<UDialogueRunner>())
            {
                Runner->StartDialogue(Dialogue);
            }
        }
    }
}
```

**Blueprint version:** `On Component Begin Overlap` → `Get Player Controller` →
`Get Component by Class (Dialogue Runner)` → `Start Dialogue`.

**Gotcha:** the overlap fires for the capsule, not the camera. If the trigger is very
thin, the player can walk through it in one frame at high speed — use a box with at
least 30 cm of depth.
