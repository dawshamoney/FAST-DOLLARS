# Skip-all button

```cpp
void UMyDialogueUI::SkipAll()
{
    // Stop anything that could block
    GetWorld()->GetTimerManager().ClearTimer(TypeTimer);
    GetWorld()->GetTimerManager().ClearTimer(AutoTimer);

    int32 Guard = 0;
    while (Runner->IsRunning() && Guard++ < 500)
    {
        if (Runner->GetStatus() == EDialogueStatus::AwaitingChoice)
        {
            // Never auto-pick a choice — stop here and hand control back.
            break;
        }
        if (!Runner->Advance()) { break; }
    }
}
```

**The guard counter is not paranoia.** A dialogue with a cycle (`N_1 → N_2 → N_1`) and no
choice node between them will loop forever. 500 iterations is a cheap, absolute ceiling.

**Never auto-pick choices.** The moment a "skip" button chooses for the player, you have
invented a bug report called "the game made my decision".
