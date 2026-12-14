# Auto-advance after N seconds

Set the node's **Auto Advance Seconds**. The runner does not tick, so your UI owns the
timer — which is the right place for it, because auto-advance is a *presentation* choice.

```cpp
void UMyDialogueUI::OnLine(FText Speaker, FText Line, UTexture2D* Portrait, bool bIsRTL)
{
    if (const FDialogueNode* Node = Runner->GetAsset()->FindNode(Runner->GetCurrentNodeId()))
    {
        if (Node->AutoAdvanceSeconds > 0.f)
        {
            GetWorld()->GetTimerManager().SetTimer(
                AutoTimer, FTimerDelegate::CreateWeakLambda(this, [this]()
                {
                    Runner->Advance();
                }), Node->AutoAdvanceSeconds, false);
        }
    }
}
```

**Always cancel the timer** on a manual advance and on conversation end, or a queued
auto-advance will fire into the *next* conversation.
