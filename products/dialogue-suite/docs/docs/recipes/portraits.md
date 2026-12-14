# Show a portrait per speaker

Two approaches, pick by project size.

## Per-node (simple)

Set `SpeakerPortrait` on each node. Fine for a handful of NPCs.

## Per-speaker (recommended)

Create a `UDataAsset` of speakers:

```cpp
USTRUCT()
struct FSpeakerProfile
{
    GENERATED_BODY()
    UPROPERTY(EditAnywhere) FText Name;
    UPROPERTY(EditAnywhere) TSoftObjectPtr<UTexture2D> Portrait;
    UPROPERTY(EditAnywhere) FLinearColor NameColor;
};

UPROPERTY(EditAnywhere) TMap<FName, FSpeakerProfile> Speakers;
```

Then in the widget:

```cpp
if (const FSpeakerProfile* P = SpeakerTable->Speakers.Find(SpeakerId))
{
    PortraitImage->SetBrushFromTexture(P->Portrait.LoadSynchronous());
    SpeakerText->SetColorAndOpacity(P->NameColor);
}
```

**Why per-speaker wins:** when an NPC's portrait changes (new armour, injured state),
you update one asset, not forty dialogue nodes.
