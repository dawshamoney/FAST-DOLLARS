# Remember which lines were already heard

`VisitedNodes` is already there, for free:

```cpp
bool ALreadyHeard(UDialogueRunner* Runner, FName NodeId)
{
    return Runner->GetRuntimeState().VisitedNodes.Contains(NodeId);
}
```

`PickedChoices` does the same for choices, which is the more useful one — it lets you
write "you already asked me that" refusals:

```
c_again=Ask about the bridge again>N_Repeat?|     ← and gate N_Repeat on it
```

For cross-conversation memory, copy these sets into your own save game once at the end
of a conversation:

```cpp
GlobalSave->HeardNodes.Append(Runner->GetRuntimeState().VisitedNodes);
```
