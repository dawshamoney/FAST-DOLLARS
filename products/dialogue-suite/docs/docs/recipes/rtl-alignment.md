# Right-align everything in Arabic

`UDialogueWidgetBase` does this for you. In a custom widget:

```cpp
void UMyDialogueUI::OnLine(FText Speaker, FText Line, UTexture2D* Portrait, bool bIsRTL)
{
    const ETextJustify::Type J = bIsRTL ? ETextJustify::Right : ETextJustify::Left;
    SpeakerText->SetJustification(J);
    LineText->SetJustification(J);

    // Mirror the portrait side, not the portrait itself
    PortraitSlot->SetHorizontalAlignment(bIsRTL ? HAlign_Right : HAlign_Left);
    PortraitSlot->SetPadding(bIsRTL
        ? FMargin(0, 0, 16, 0)
        : FMargin(16, 0, 0, 0));
}
```

**Do not flip the whole widget with `RenderTransform`.** Scaling X by −1 mirrors the text
itself, which is already handled by the renderer, and produces mirrored Latin words —
the exact bug the RTL module exists to prevent.
