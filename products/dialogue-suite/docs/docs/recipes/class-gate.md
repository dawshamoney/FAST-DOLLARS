# Give different options to different classes

Push the class once, gate many choices:

```cpp
Runner->SetVariable("IsRogue",  Stats->Class == EClass::Rogue ? 1 : 0);
Runner->SetVariable("IsCleric", Stats->Class == EClass::Cleric ? 1 : 0);
```

Then gate with `IsRogue >= 1`.

**Why numeric instead of a flag:** using `>=` on a numeric lets you later add tiers
(`RogueLevel >= 3`) without changing the CSV schema or adding a new condition type.

For a cleaner authoring experience, name the variable after the question it answers:

```
IsRogue>=1
```
reads better in a spreadsheet than `Class==2`.
