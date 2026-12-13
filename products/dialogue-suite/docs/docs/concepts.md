# Core concepts

Five objects. Once these click, everything else is detail.

---

## 1. `UDialogueAsset` — the script

A data asset holding an array of nodes. It is **immutable at runtime**: playing a
dialogue never writes to it. That is why the same asset can be shared by every player
in a multiplayer game, and why saving is trivial.

```
UDialogueAsset
├── StartNodeId        FName
└── Nodes              TArray<FDialogueNode>
```

Create one: right-click in the Content Browser → **Dialogue**.

---

## 2. `FDialogueNode` — one beat

```cpp
FName               NodeId;
EDialogueNodeType   NodeType;       // Line | Choice | Event | End
FText               SpeakerName;    // empty = narrator
FText               Text;
TSoftObjectPtr<UTexture2D> SpeakerPortrait;
TSoftObjectPtr<USoundBase> VoiceOver;
FName               NextNodeId;     // used by Line and Event
TArray<FDialogueChoice> Choices;    // used by Choice
TArray<FDialogueCondition> EnterConditions;
FName               OnEnterEvent;
bool                bForceRTL;
float               AutoAdvanceSeconds;
```

### Node types

| Type | What happens | Then |
|---|---|---|
| **Line** | Shows text + speaker + optional portrait | Waits for `Advance()`, or auto-advances after `AutoAdvanceSeconds` |
| **Choice** | Shows text, then the list of valid choices | Waits for `SelectChoice()` |
| **Event** | Fires `OnDialogueEvent(OnEnterEvent)` — no UI | Continues to `NextNodeId` immediately |
| **End** | Ends the conversation | Fires `OnDialogueFinished` |

> **Event nodes are the glue to gameplay.** Use them to open a door, grant an item,
> start a quest, or jump to a different dialogue — without writing a custom node type.

---

## 3. `FDialogueChoice` — one option

```cpp
FName                        ChoiceId;        // stable, never auto-generated
FText                        Text;
FName                        TargetNodeId;    // empty = ends the conversation
TArray<FDialogueCondition>   Conditions;
bool                         bShowWhenLocked;
FText                        LockedHint;
FName                        OnPickedEvent;
```

**`ChoiceId` is a contract.** It appears in save games and analytics, so renaming one
after release breaks existing saves for that choice. Add new ones instead of renaming.

---

## 4. `FDialogueCondition` — the gate

```cpp
FName             Key;       // variable or flag name
EDialogueCompare  Compare;   // == != > >= < <= IsSet IsNotSet
float             Value;
bool              bFailIfMissing;
```

Conditions are evaluated **at the moment the node or choice is presented**, against
the runner's runtime state. They are also **re-checked when a choice is picked** — so
stale UI can never route the player down an invalid branch.

```cpp
// Reputation gate
Key = "PlayerReputation"  Compare = GreaterOrEqual  Value = -10

// Flag gate
Key = "HasSilverTongue"   Compare = IsSet
```

`bFailIfMissing` controls what happens when a key was never set: `true` = treat the
condition as failed (safe default), `false` = treat the missing value as `0`.

---

## 5. `FDialogueRuntimeState` — everything that changes

```cpp
TWeakObjectPtr<const UDialogueAsset> Asset;
EDialogueStatus   Status;          // Idle | ShowingLine | AwaitingChoice | Finished
FName             CurrentNodeId;
TArray<FName>     VisitedNodes;
TSet<FName>       PickedChoices;
TMap<FName,float> Variables;
TSet<FName>       Flags;
```

**No pointers, no UObjects, no custom serialization.** Put this struct in any save game
and it round-trips. This is the single most important design decision in the plugin.

---

## How a playthrough flows

```
StartDialogue(Asset)
   │
   ├─ EnterNode(StartNodeId)
   │     ├─ evaluate EnterConditions ──── fail ──► OnDialogueFinished (graceful)
   │     ├─ append to VisitedNodes
   │     ├─ OnNodeEntered
   │     └─ OnDialogueEvent(OnEnterEvent)  if set
   │
   ├─ PresentCurrentNode()
   │     ├─ OnLineShown(Speaker, Text, Portrait, bIsRTL)
   │     └─ if Choice ──► OnChoicesShown(AvailableChoices)
   │
   ├─ Advance()            ──► EnterNode(NextNodeId)
   └─ SelectChoice(id)     ──► OnDialogueEvent(OnPickedEvent)
                           ──► EnterNode(TargetNodeId)
```

---

## Events (bind these in your UI)

| Event | Fires when | Use it for |
|---|---|---|
| `OnNodeEntered` | Any node becomes current | Analytics, camera cuts |
| `OnLineShown` | Text is ready to display | Your dialogue widget |
| `OnChoicesShown` | Choices are available | Your choice list |
| `OnDialogueEvent` | An authored event fires | Gameplay hooks |
| `OnDialogueFinished` | Conversation ends | Re-enable input, close UI |

---

## Two more things worth knowing

**Validation.** `UDialogueAsset::Validate()` returns human-readable problems: broken
targets, duplicate ids, dead ends, empty choice lists. It runs automatically as an
Unreal data validation check, and the editor toolbar has a **Validate** button.

**Assets are shareable.** Because the asset is read-only at runtime, a single asset
can drive ten thousand NPCs. Only the runner's state is per-player.
