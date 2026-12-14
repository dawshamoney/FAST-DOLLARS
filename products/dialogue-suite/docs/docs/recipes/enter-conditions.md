# Gate a whole conversation

`EnterConditions` on a node stop the conversation *gracefully* when the gate fails:

```cpp
Runner->StartDialogue(Asset);          // returns true
// ... node's EnterConditions fail ...
// OnDialogueFinished fires with the current node id
```

Use it for:

- "This NPC only talks to you after chapter 3."
- "The guard refuses if you are hostile."
- "This branch only exists for players who spared the prisoner."

```csv
N_Start,Line,Guard,"You again.",N_Ask,,,,N_Start,rep<=-20
```

**Difference from a choice condition:** a failed choice condition hides one row. A
failed enter condition ends the conversation. Choose deliberately — silently ending a
conversation feels broken if the player expected to talk.
