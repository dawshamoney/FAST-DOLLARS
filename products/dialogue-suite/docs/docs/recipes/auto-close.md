# Close the UI when the conversation ends

```cpp
void UMyDialogueWidget::NativeConstruct()
{
    Super::NativeConstruct();
    if (UDialogueRunner* Runner = GetOwner()->FindComponentByClass<UDialogueRunner>())
    {
        Runner->OnDialogueFinished.AddDynamic(this, &UMyDialogueWidget::HandleFinished);
    }
}

void UMyDialogueWidget::HandleFinished(FName LastNodeId)
{
    RemoveFromParent();
    // hand control back
    if (APlayerController* PC = GetOwningPlayer())
    {
        PC->SetIgnoreMoveInput(false);
        PC->SetIgnoreLookInput(false);
        PC->SetShowMouseCursor(false);
    }
}
```

**Gotcha:** `RemoveFromParent()` inside the delegate that the runner is broadcasting is
safe here because the runner only holds the delegate handle, not the widget. Unbind in
`NativeDestruct` anyway — defensive, and it makes the lifetime obvious to the next reader.
