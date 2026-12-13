# Use my own dialogue widget

You never have to use the bundled UI. The runner is UI-agnostic.

## Minimum viable custom widget

```cpp
UCLASS()
class UMyDialogueUI : public UUserWidget
{
    GENERATED_BODY()

protected:
    UPROPERTY(meta = (BindWidget)) TObjectPtr<UTextBlock> SpeakerText;
    UPROPERTY(meta = (BindWidget)) TObjectPtr<UTextBlock> LineText;
    UPROPERTY(meta = (BindWidget)) TObjectPtr<UVerticalBox> Choices;

    virtual void NativeConstruct() override
    {
        Super::NativeConstruct();
        if (UDialogueRunner* R = GetOwningPlayer()->FindComponentByClass<UDialogueRunner>())
        {
            Runner = R;
            // Three dynamic delegates: handlers MUST be UFUNCTION or the bind
            // compiles and silently never fires.
            R->OnLineShown.AddDynamic(this, &UMyDialogueUI::OnLine);
            R->OnDialogueFinished.AddDynamic(this, &UMyDialogueUI::OnEnd);

            // OnChoicesShown carries a TArray of a USTRUCT, which UHT cannot expose
            // as a dynamic delegate, so it is a plain C++ multicast delegate.
            R->OnChoicesShown.AddUObject(this, &UMyDialogueUI::OnChoices);
        }
    }

    virtual void NativeDestruct() override
    {
        if (Runner)
        {
            Runner->OnLineShown.RemoveDynamic(this, &UMyDialogueUI::OnLine);
            Runner->OnDialogueFinished.RemoveDynamic(this, &UMyDialogueUI::OnEnd);
            Runner->OnChoicesShown.RemoveAll(this);
        }
        Super::NativeDestruct();
    }

    UFUNCTION() void OnLine(FText Speaker, FText Line, UTexture2D* Portrait, bool bIsRTL)
    {
        SpeakerText->SetText(Speaker);
        LineText->SetText(Line);
        LineText->SetJustification(bIsRTL ? ETextJustify::Right : ETextJustify::Left);
    }

    // Plain C++ handler: no UFUNCTION, takes the array by const reference.
    void OnChoices(const TArray<FDialogueChoice>& Available) { /* build rows */ }

    UFUNCTION() void OnEnd(FName LastNode) { RemoveFromParent(); }

    UPROPERTY() TObjectPtr<UDialogueRunner> Runner;
};
```

## Or extend the bundled one

Make a Widget Blueprint with parent class **Dialogue Widget Base**, put your own
`TextBlock`/`Image`/`VerticalBox` in the Designer, and name them exactly:

| Widget name | Bound to |
|---|---|
| `SpeakerText` | speaker name |
| `LineText` | line body |
| `PortraitImage` | portrait |
| `ChoiceContainer` | choice list |

Name them right and the base class wires everything: direction, alignment, locked
choices, input.

**Design principle behind this:** the plugin owns *state and flow*, your project owns
*looks*. That is why there is no theme system, no style asset, and no "Dialogue
Appearance" settings panel to fight with.
