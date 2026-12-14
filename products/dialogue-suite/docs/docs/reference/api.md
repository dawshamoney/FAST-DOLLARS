# API reference

Everything public, grouped by class. All Blueprint-exposed functions are marked.

---

## `UDialogueRunner` — the player-facing component

Add to the Player Controller (or any persistent actor).

### Flow

| Function | BP | Returns | Notes |
|---|---|---|---|
| `StartDialogue(UDialogueAsset*)` | ✅ | `bool` | Starts at `StartNodeId` |
| `StartDialogueAtNode(UDialogueAsset*, FName)` | ✅ | `bool` | For "continue" flows |
| `Advance()` | ✅ | `bool` | Line → next. False while awaiting a choice |
| `SelectChoice(int32)` | ✅ | `bool` | Index into the **available** list |
| `SelectChoiceById(FName)` | ✅ | `bool` | Stable id — prefer from game code |
| `StopDialogue()` | ✅ | `void` | Fires `OnDialogueFinished` |

### State queries

| Function | BP | Returns |
|---|---|---|
| `GetAsset()` | ✅ | `UDialogueAsset*` |
| `IsRunning()` | ✅ | `bool` |
| `GetStatus()` | ✅ | `EDialogueStatus` |
| `GetCurrentNodeId()` | ✅ | `FName` |
| `GetAvailableChoices()` | ✅ | `TArray<FDialogueChoice>` |
| `GetAllChoices()` | ✅ | `TArray<FDialogueChoice>` (includes locked) |
| `GetRuntimeState()` | ✅ | `FDialogueRuntimeState` (by value — UHT cannot marshal a const ref) |
| `ResetContext()` | ✅ | Clears variables, flags and visited nodes |

### Context

| Function | BP | Notes |
|---|---|---|
| `SetVariable(FName, float)` | ✅ | Push game state in before/while talking |
| `GetVariable(FName)` | ✅ | Returns 0 when missing |
| `SetFlag(FName, bool)` | ✅ | Boolean flag |
| `HasFlag(FName)` | ✅ | |
| `RestoreState(const FDialogueRuntimeState&)` | ✅ | Re-enters the saved node |

### Events

| Delegate | Signature |
|---|---|
| `OnNodeEntered` | `(UDialogueAsset*, FName NodeId)` |
| `OnLineShown` | `(FText Speaker, FText Text, UTexture2D* Portrait, bool bIsRTL)` |
| `OnChoicesShown` | `(const TArray<FDialogueChoice>&)` — **plain C++ delegate**, `AddUObject` not `AddDynamic` |
| `OnDialogueEvent` | `(FName EventName)` |
| `OnDialogueFinished` | `(FName LastNodeId)` |

### Config

| Property | Default | Notes |
|---|---|---|
| `bStrictConditions` | `true` | Missing key fails the condition |

---

## `UDialogueAsset` — the script

| Function | BP | Notes |
|---|---|---|
| `FindNode(FName)` | ✅ | `const FDialogueNode*`, nullptr when absent |
| `Validate()` | ✅ | `TArray<FString>` of problems |

Also implements `IsDataValid()`, so Unreal's data validation catches broken targets at
save/build time.

### Properties

```
FName                StartNodeId
TArray<FDialogueNode> Nodes
FString              AuthorNotes
```

---

## `FDialogueNode`

```
FName                       NodeId
EDialogueNodeType           NodeType        // Line | Choice | Event | End
FText                       SpeakerName
TSoftObjectPtr<UTexture2D>  SpeakerPortrait
FText                       Text
TSoftObjectPtr<USoundBase>  VoiceOver
float                       AutoAdvanceSeconds
FName                       NextNodeId
TArray<FDialogueChoice>     Choices
TArray<FDialogueCondition>  EnterConditions
FName                       OnEnterEvent
bool                        bForceRTL
```

---

## `FDialogueChoice`

```
FName                       ChoiceId
FText                       Text
FName                       TargetNodeId    // empty = ends conversation
TArray<FDialogueCondition>  Conditions
bool                        bShowWhenLocked
FText                       LockedHint
FName                       OnPickedEvent
```

---

## `FDialogueCondition`

```
FName             Key
EDialogueCompare  Compare    // Equal NotEqual Greater GreaterOrEqual Less LessOrEqual IsSet IsNotSet
float             Value
bool              bFailIfMissing = true
```

---

## `FDialogueRuntimeState`

```
TWeakObjectPtr<const UDialogueAsset> Asset
EDialogueStatus       Status
FName                 CurrentNodeId
TArray<FName>         VisitedNodes
TSet<FName>           PickedChoices
TMap<FName, float>    Variables
TSet<FName>           Flags
```

Methods: `Reset()`, `GetVariable(Key, Default)`, `SetVariable(Key, Value)`,
`HasFlag(Key)`, `SetFlag(Key, bool)`.

**Serialization:** plain USTRUCT, no pointers. Put it in any `USaveGame`.

---

## `UDialogueSaveGame`

| Static | BP | Notes |
|---|---|---|
| `Create(const FDialogueRuntimeState&)` | ✅ | Builds a save object |
| `SaveToSlot(State, Slot, UserIndex)` | ✅ | Wrapper around `UGameplayStatics` |
| `LoadFromSlot(Slot, UserIndex)` | ✅ | nullptr when the slot is empty |

---

## `UDialogueWidgetBase` — the bundled UI

Widget Blueprints can derive from this. All bound widgets are optional; when absent the
class builds its own layout.

### BindWidget names

`SpeakerText` · `LineText` · `PortraitImage` · `ChoiceContainer` · `RootPanel`

### Functions

| Function | BP | Notes |
|---|---|---|
| `BindRunner(UDialogueRunner*)` | ✅ | Auto-called when `bAutoBindToPlayerController` |
| `UnbindRunner()` | ✅ | |
| `AdvanceLine()` | ✅ | |
| `PickChoice(int32)` | ✅ | |
| `IsDialogueActive()` | ✅ | |
| `OnLineDisplayed(...)` | override | Blueprint event |
| `OnChoicesRebuilt(int32, int32)` | override | Blueprint event |
| `OnConversationEnded(FName)` | override | Blueprint event |
| `OnChoiceClickedInternal(int32)` | override | Blueprint native event |

### Config

| Property | Default |
|---|---|
| `bAutoBindToPlayerController` | `true` |
| `AdvanceKey` | `SpaceBar` |
| `bBuildFallbackUI` | `true` |
| `bShowLockedChoices` | `true` |

---

## `UDialogueChoiceButton`

A `UButton` that carries `int32 ChoiceIndex` and broadcasts
`OnChoiceClicked(int32 ChoiceIndex)`.

Exists because `UButton::OnClicked` passes no arguments — the usual workaround is an
index→widget map that silently goes stale when the list is rebuilt.

---

## `DialogueSuite` namespace (plain C++)

```cpp
// conditions
bool EvaluateCondition(const FDialogueCondition&, const FDialogueRuntimeState&);
bool EvaluateConditions(const TArray<FDialogueCondition>&, const FDialogueRuntimeState&);
bool IsChoiceAvailable(const FDialogueChoice&, const FDialogueRuntimeState&);

// text direction
bool   IsRTLCulture(const FString& Culture);
bool   IsCurrentCultureRTL();
bool   IsTextRTLExtent(const FString& Text);
bool   ShouldRenderRTL(const FDialogueNode&);
FString ToVisualOrder(const FString& Logical, bool bIsRTL);
FString ApplyDirectionalIsolates(const FString& Logical);

// csv
bool          IsConditionList(const FString& Text);   // "rep>=5" / "HasKey"
FString       ExportToCSV(const UDialogueAsset*);
FImportResult ImportFromCSV(UDialogueAsset*, const FString& CSV);
bool          ExportToFile(const UDialogueAsset*, const FString& AbsolutePath);
FImportResult ImportFromFile(UDialogueAsset*, const FString& AbsolutePath);
```

`FImportResult`:

```cpp
bool            bSuccess;
int32           NodesImported;
TArray<FString> Errors;
TArray<FString> Warnings;
```

**The importer is non-destructive.** It parses into a scratch array and only replaces
the asset's node list when the file has zero errors. A bad CSV therefore reports
problems and leaves your existing dialogue untouched — it cannot eat a morning's work.

**Warnings you will see:** unreachable nodes (reported exactly as the offline
validator reports them), a defaulted `StartNodeId`, and empty trailing cells.


---

## Enums

### `EDialogueNodeType`
`Line` · `Choice` · `Event` · `End`

### `EDialogueCompare`
`Equal` · `NotEqual` · `Greater` · `GreaterOrEqual` · `Less` · `LessOrEqual` ·
`IsSet` · `IsNotSet`

### `EDialogueStatus`
`Idle` · `ShowingLine` · `AwaitingChoice` · `Finished`
