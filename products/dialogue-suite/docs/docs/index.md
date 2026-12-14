# Dialogue Suite Pro — Documentation

> **Branching dialogue for Unreal Engine 5.4 – 5.8.**
> Conditions, spreadsheet authoring, save/load, and Arabic/RTL support — with full C++ source.

---

## What this is

Dialogue Suite Pro is a complete dialogue system for Unreal Engine 5. It covers the
part most dialogue plugins skip: the production work around the text.

| You need | Where it lives |
|---|---|
| Branching conversations | `UDialogueAsset` + `UDialogueRunner` |
| Choices that depend on game state | `FDialogueCondition` (8 operators) |
| Writers working outside Unreal | CSV import / export |
| Saving progress mid-conversation | `FDialogueRuntimeState` |
| Arabic / Hebrew / Persian / Urdu | `DialogueTextDirection` module |
| A working UI in 5 minutes | `UDialogueWidgetBase` |
| Something to look at immediately | `ADialogueDemoNPC` (pure C++, no assets) |

Nothing here modifies the engine. The plugin is a normal code plugin: drop it in
`YourProject/Plugins/`, enable it, done.

> **Want to see it working before you build anything?** Open an Empty Level, set the
> GameMode override to **Dialogue Demo Game Mode**, and press Play. A complete
> conversation — including a locked choice and an Arabic scene — runs with no assets.
> See [Try it in three minutes](demo.md).

---

## Install

**From Fab:** use **Add to Project** in the launcher, or download and extract the
`.zip` into `YourProject/Plugins/DialogueSuite/`.

**From source:**

```bash
cd YourProject/Plugins
git clone <your-repo> DialogueSuite
```

Then:

1. Open your project. Unreal will ask to rebuild the modules — say yes.
2. **Edit → Plugins → Game Systems → Dialogue Suite Pro** → enable → restart.
3. Confirm the module loaded: **Window → Output Log**, search for `DialogueSuite`.

> **Blueprint-only projects:** you can use the plugin without writing C++, but the
> project must be able to compile modules. If your project has no `Source/` folder,
> add one empty C++ class once (**Tools → New C++ Class → Actor**), then rebuild.

---

## Your first conversation in 5 minutes

### 1. Create the asset

Content Browser → right-click → **Dialogue** → name it `DA_Greeting`.

### 2. Add nodes

Open the asset. The editor shows a node list on the left and the details panel on the
right. Click **Add Node** twice.

| Node | Type | Speaker | Text | Next |
|---|---|---|---|---|
| `N_1` | Line | Guide | "You made it." | `N_2` |
| `N_2` | Choice | Guide | "What now?" | — |

On `N_2`, add two choices:

| ChoiceId | Text | Target |
|---|---|---|
| `c_stay` | "I'll stay." | `N_1` |
| `c_leave` | "I'm leaving." | *(empty = ends)* |

Set **Start Node Id** to `N_1`.

### 3. Add the runner

Open your Player Controller Blueprint → **Add Component → Dialogue Runner**.

### 4. Add the UI

Create a Widget Blueprint with parent class **Dialogue Widget Base**. Nothing else
needed — it builds its own layout and finds the runner automatically.

Add it to the viewport from your Player Controller on **BeginPlay**.

### 5. Play

```
BeginPlay → Create Widget (WBP_Dialogue) → Add to Viewport
Then call: DialogueRunner → Start Dialogue → select DA_Greeting
```

Press **Space** to advance lines. Click a choice to pick it.

---

## Where to go next

- **[Core concepts](concepts.md)** — assets, nodes, choices, conditions, state
- **[CSV workflow](csv.md)** — the part that saves you weeks
- **[Arabic & RTL](rtl.md)** — what the RTL module actually does
- **[Recipes](recipes/index.md)** — 30 copy-paste solutions
- **[API reference](reference/api.md)** — every public function

---

## Support

- **Docs:** this site
- **Issues:** your support URL
- **Response time:** 48 business hours (Professional tier), community (Personal tier)

---

## License

Standard Fab License. Source included. Use in unlimited commercial projects.
Do not redistribute the source as a standalone asset or template.
