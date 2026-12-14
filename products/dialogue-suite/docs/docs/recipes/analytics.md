# Track which choices players actually pick

```cpp
void AMyController::BeginPlay()
{
    Super::BeginPlay();
    Runner->OnNodeEntered.AddDynamic(this, &AMyController::TrackNode);
    Runner->OnDialogueFinished.AddDynamic(this, &AMyController::TrackConversation);
}

void AMyController::TrackNode(const UDialogueAsset* Asset, FName NodeId)
{
    Analytics->Event("dialogue_node", {
        {"asset",  Asset->GetName()},
        {"node",   NodeId.ToString()},
        {"player", GetUniquePlayerId()}   // hashed, never raw
    });
}

void AMyController::TrackConversation(FName LastNodeId)
{
    const FDialogueRuntimeState S = Runner->GetRuntimeState();  // returned by value
    Analytics->Event("dialogue_finished", {
        {"nodes_visited", S.VisitedNodes.Num()},
        {"choices_picked", S.PickedChoices.Num()},
        {"last_node", LastNodeId.ToString()}
    });
}
```

**What to look for:** a choice that is never picked is a choice that is gated wrong, or
written badly, or invisible. This is how you find out which — and it is exactly the data
that tells you what to write next.

**Privacy:** hash or omit player ids unless you have consent. `ChoiceId` alone is usually
enough for design decisions and carries no personal data.
