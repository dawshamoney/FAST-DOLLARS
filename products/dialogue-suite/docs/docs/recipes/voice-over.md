# Play voice-over per line

Every node has a `VoiceOver` soft sound reference. Load and play it when the line shows:

```cpp
void UMyDialogueWidget::OnLineDisplayed_Implementation(const FText& Speaker, const FText& Line, bool bIsRTL)
{
    if (const UDialogueAsset* Asset = Runner->GetAsset())
    {
        if (const FDialogueNode* Node = Asset->FindNode(Runner->GetCurrentNodeId()))
        {
            if (USoundBase* VO = Node->VoiceOver.LoadSynchronous())
            {
                UGameplayStatics::PlaySound2D(this, VO);
            }
        }
    }
}
```

**Better for shipping:** preload the whole asset's voice assets on conversation start,
or the first line will hitch while the soft pointer resolves.

```cpp
// one line in your loading step
for (const FDialogueNode& N : Asset->Nodes)
    if (!N.VoiceOver.IsNull()) N.VoiceOver.LoadSynchronous();
```
