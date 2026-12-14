# Hide an option until the player has an item

**This is the most common real-world requirement, and it is where dialogue systems
usually force you to write custom code.**

## Step 1 — push game state into the runner

Do this once when the conversation starts, and again whenever inventory changes:

```cpp
void AMyPlayerController::SyncDialogueContext(UDialogueRunner* Runner)
{
    Runner->SetFlag("HasSilverTongue", Inventory->HasItem("SilverTongue"));
    Runner->SetFlag("HasKey",          Inventory->HasItem("BridgeKey"));
    Runner->SetVariable("PlayerReputation", ReputationSystem->GetReputation("Guards"));
    Runner->SetVariable("Gold",            Inventory->GetGold());
}
```

## Step 2 — gate the choice in the asset

Open the choice and add a condition:

| Field | Value |
|---|---|
| Key | `HasSilverTongue` |
| Compare | `Is Set` |
| Fail If Missing | `true` |

Or in CSV:

```
c_talkdown=Let me pass, sergeant.>N_Pass?HasSilverTongue
```

## Step 3 — nothing else

The choice simply does not appear until the flag is set. No branching logic in
Blueprints, no custom node types, no per-quest code.

**Why a flag and not a direct item check:** the dialogue system has no business knowing
what an inventory is. Pushing state in at the boundary keeps the plugin dependency-free
and makes it trivially testable — you can unit test a conversation without spawning a
player.
