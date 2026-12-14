# CSV authoring workflow

> The feature that pays for the plugin. Your writer never opens Unreal.

---

## Why CSV

A dialogue system is only as good as the speed at which writers can change text.
Editing nodes one by one in a details panel is fine for ten lines and unbearable for
two thousand. CSV gives you:

- **Google Sheets / Excel** editing, with comments, colour, and review workflows
- **Version control diffs** that a human can read (`- "Hello." / + "Hello there."`)
- **Translation hand-off** without installing Unreal on a translator's machine
- **Bulk find-and-replace** across an entire script in seconds

---

## The format

One row per node. Choices live on the node's row.

```csv
NodeId,Type,Speaker,Text,Next,Choices,Event,ForceRTL,EnterConditions
N_Start,Line,Guard,"Halt. This bridge is closed.",N_Ask,,,0,
N_Ask,Choice,Guard,"State your business.","","c_reason=Just passing.>N_Pass?|c_leave=Leave.>N_End?",,0,
N_Pass,Line,Guard,"Then walk in the dark.",N_End,,,0,
N_End,End,,,,,,0,
```

### Columns

| Column | Type | Notes |
|---|---|---|
| `NodeId` | text | Unique. Use a prefix + number (`N_001`). |
| `Type` | `Line` \| `Choice` \| `Event` \| `End` | Case-insensitive |
| `Speaker` | text | Empty = narrator |
| `Text` | text | Quote it if it contains a comma |
| `Next` | text | Next node for Line / Event |
| `Choices` | encoded | See below |
| `Event` | text | Gameplay event name |
| `ForceRTL` | `1` \| `0` | Force right-to-left rendering |
| `EnterConditions` | encoded | Gate the whole node |

### Encoding choices

```
ChoiceId=Text>TargetNodeId?Condition1|Condition2
```

Multiple choices are separated by `|`.

```
c_reason=Just passing through.>N_Pass?|c_help=Someone needs help.>N_Help?rep<=-10
```

Breaking that down:

| Part | Meaning |
|---|---|
| `c_reason` | ChoiceId |
| `Just passing through.` | Display text |
| `>N_Pass` | Target node |
| `?` | Everything after this is conditions |
| `rep<=-10` | Condition: variable `rep` ≤ −10 |

### Encoding conditions

```
Key OP Value
```

`OP` is one of `==` `!=` `>` `>=` `<` `<=`. For flags, use a bare key (means *is set*).

```
PlayerReputation>=5      numeric compare
HasSilverTongue          flag is set
```

Multiple conditions are separated by `|` or `;`.

> **Why `?` and `|` instead of commas and semicolons?** Because `,` is the CSV
> separator and `;` is what half the world's Excel locales use. Using them inside a
> field is the #1 way CSV round-trips get corrupted.

---

## Round-trip workflow

```
Unreal  ──Export CSV──►  Google Sheets  ──edit──►  Import CSV  ──►  Unreal
```

1. In the dialogue editor toolbar, click **Export CSV**. Save next to your asset.
2. Open in Google Sheets. The header row is fixed — do not rename or reorder columns.
3. Writers edit freely. Translators add rows in a copy of the file.
4. Click **Import CSV** in Unreal. Nodes are replaced; you get a report.

The import reports **errors** (duplicate ids, broken targets) and **warnings**
(unreachable nodes, missing targets). Errors block the import of that row; warnings
do not.

> **Import replaces the node list.** It is not a merge. Keep the CSV in source
> control and treat it as the master copy if writers are actively editing.

---

## Offline validation (no Unreal needed)

The repo ships a validator you can run in CI. It catches the mistakes that would
otherwise reach a reviewer or a buyer:

```bash
python3 tools/test_csv_roundtrip.py path/to/dialogue.csv
```

It checks for:

1. Malformed CSV
2. Duplicate `NodeId`
3. Broken `Next` targets
4. Broken choice targets
5. `Choice` nodes with zero choices
6. `Line` nodes with no continuation
7. Empty or duplicate `ChoiceId`
8. Conditions with an empty key
9. Unreachable nodes
10. Arabic/Hebrew text with `ForceRTL=0`

Wire it into your build pipeline and a broken script never ships.

---

## Conventions that scale

| Convention | Why it matters |
|---|---|
| `N_001`, `N_002`… | Sortable, stable, greppable |
| `c_` prefix for choices | Instantly distinguishes them in logs and saves |
| One CSV per conversation | Keeps diffs small and merge conflicts rare |
| Never rename a `ChoiceId` after release | It is in players' save games |
| Put `EnterConditions` on the node, not on every choice | Cleaner and faster to reason about |

---

## Multi-language

Keep **one CSV per language**, with identical `NodeId` and `ChoiceId` columns:

```
Dialogue/EN/DS_Guard.csv
Dialogue/AR/DS_Guard.csv
Dialogue/FR/DS_Guard.csv
```

Import each into a separate `UDialogueAsset`, then pick the asset by culture at
runtime:

```cpp
UDataAsset* PickByCulture(TMap<FString, TSoftObjectPtr<UDialogueAsset>> Table);
```

Because every text field is `FText`, Unreal's own localization pipeline still works
if you prefer string tables over per-language assets. Both approaches are supported.
