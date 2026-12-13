# Cost gold when an option is chosen

Two parts: gate the choice, then charge for it.

**Gate:** condition `Gold >= 50`.

**Charge:** an event on the choice.

```
c_bribe=Here, fifty gold.>N_Bribe?Gold>=50|
```

On the choice, set **On Picked Event** to `PayBribe`.

```cpp
void AMyPlayerController::HandleDialogueEvent(FName EventName)
{
    if (EventName == "PayBribe")
    {
        Inventory->SpendGold(50);
        SyncDialogueContext(Runner);   // keep the runner's copy honest
    }
}
```

**Gotcha:** the runner's `Gold` is a snapshot. After you spend, push the new value back
or the next choice will still think the player is rich.
