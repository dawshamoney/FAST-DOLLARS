# Arabic, Hebrew, Persian and Urdu (RTL)

> This is the module nobody else ships. If you localize for MENA, read this page first.

---

## The problem, concretely

Arabic text in a Western game engine breaks in four different ways, and most teams
only discover the third one after their Arabic build ships.

### 1. Run direction

A sentence is stored in *logical* order (the order you type it) but must be drawn in
*visual* order (the order the eye reads it). If your renderer ignores this, the
sentence reads backwards — not mirrored, just wrong.

### 2. Mixed scripts

This is the one that exposes weak implementations:

```
سجل الدخول إلى Fortnite للحصول على 50% خصم
```

There is a Latin brand in the middle of an Arabic sentence, and a Latin percentage.
A naive implementation reverses the whole string, mangling `Fortnite` into `etnirtroF`.

The correct behaviour is the Unicode Bidirectional Algorithm: the Arabic runs flow
right-to-left, the Latin and number runs keep their internal left-to-right order, and
the runs are sequenced by the base direction.

### 3. Mirrored punctuation

In RTL text, `(` visually becomes `)` and `[` becomes `]`. This is not a font trick —
it is a property of the character. If you do not mirror, Arabic text shows
`(مرحبا` where it should show `مرحبا)`.

### 4. Line alignment

A right-to-left language reads from the right. Text justified left in an Arabic UI is
not a bug the engine reports; it is just visibly wrong to 400 million potential players.

### 5. Numbers

Arabic-Indic digits (`٠١٢٣`) and Western digits (`0123`) behave differently in bidi
context. A percentage like `50%` written inside Arabic text must stay `50%` and not
become `%50`.

---

## What this plugin does

### Direction detection

`DialogueSuite::IsTextRTLExtent(Text)` counts RTL code points against LTR letters across
the Arabic, Hebrew, Syriac, Thaana, NKo, Samaritan, Arabic Supplement/Extended and
Arabic Presentation Forms blocks. Mixed content resolves to whichever dominates.

```cpp
if (DialogueSuite::IsTextRTLExtent(Line))
{
    // the line is predominantly RTL
}
```

### Culture detection

```cpp
DialogueSuite::IsRTLCulture("ar-EG");   // true
DialogueSuite::IsRTLCulture("ar");      // true
DialogueSuite::IsRTLCulture("he-IL");   // true
DialogueSuite::IsRTLCulture("fa");      // true
DialogueSuite::IsRTLCulture("en-US");   // false
```

Supported base languages: `ar`, `he`, `fa`, `ur`, `ps`, `sd`, `yi`, `ug`, `ku`, `ckb`.

### Per-node resolution

Every node resolves its direction with this precedence:

1. `bForceRTL` on the node (you know better than the heuristic — use it for names,
   brand strings, and any line where the detected direction is wrong)
2. Active engine culture is RTL → RTL
3. Text dominance → RTL if Arabic/Hebrew letters outnumber Latin letters

The result arrives at your UI as the `bIsRTL` parameter of `OnLineShown`, so your widget
never has to compute it.

### Visual reordering

```cpp
FString Visual = DialogueSuite::ToVisualOrder(LogicalText, /*bIsRTL*/ true);
```

Tokenises into RTL runs, LTR runs, and digit runs; reverses run order; keeps LTR and
digit runs internally left-to-right; mirrors paired punctuation.

### Directional isolates

```cpp
FString Safe = DialogueSuite::ApplyDirectionalIsolates(LogicalText);
```

Wraps LTR runs in `U+2066 … U+2069` (LRI … PDI). If your text renderer implements the
Unicode Bidi Algorithm correctly, this is the *preferred* approach because it preserves
shaping and lets the renderer do the hard part.

---

## Practical setup

### Step 1 — allow the culture

`Config/DefaultEngine.ini`:

```ini
[Internationalization]
+LocalizedCultures=ar
+CulturesToStage=ar
```

### Step 2 — a font with Arabic glyphs

The default Roboto has **no Arabic coverage**. You will get tofu boxes and blame the
plugin. Use one of:

| Font | Licence | Notes |
|---|---|---|
| **Noto Naskh Arabic** | SIL OFL | Excellent default, wide coverage |
| **Noto Kufi Arabic** | SIL OFL | Geometric, good for UI headings |
| **Cairo** | SIL OFL | Modern, pairs well with Latin UI fonts |
| **IBM Plex Sans Arabic** | SIL OFL | Very even at small sizes |

Import the `.ttf` into Unreal, then create a **Font** asset with a *Fallback* pointing
at your Latin font. Set it as the font on the `TextBlock`s in your dialogue widget.

> **Shaping note.** Unreal 5.3+ shapes Arabic correctly through HarfBuzz in Slate.
> If you are on an older version, or your text comes out as disconnected letters, that
> is engine-side shaping — not a dialogue logic issue.

### Step 3 — let the widget handle alignment

`UDialogueWidgetBase` sets justification from `bIsRTL` automatically. If you are using
your own widget, do this:

```cpp
void UMyWidget::OnLine(FText Speaker, FText Line, bool bIsRTL)
{
    LineText->SetText(Line);
    LineText->SetJustification(bIsRTL ? ETextJustify::Right : ETextJustify::Left);
    SpeakerText->SetJustification(bIsRTL ? ETextJustify::Right : ETextJustify::Left);

    // Optional: mirror the portrait to the other side of the panel
    PortraitBox->SetHorizontalAlignment(
        bIsRTL ? HAlign_Right : HAlign_Left);
}
```

### Step 4 — force direction where the heuristic is wrong

| Case | Why | Fix |
|---|---|---|
| All-Latin brand name in an Arabic line | Dominance may flip | `bForceRTL = true` |
| Numeric-only line (`"1999"`) | No letters to count | Set the node's `bForceRTL` |
| Mixed 50/50 | Tie breaks to LTR | Set explicitly |

---

## Testing checklist

Before you ship an Arabic build, verify these six cases. They cover ~95% of real
breakage:

- [ ] Pure Arabic sentence renders right-to-left
- [ ] `سجل الدخول إلى Fortnite` — the Latin word stays readable left-to-right
- [ ] `50% خصم` — the number keeps its order, `%` attaches to the number correctly
- [ ] Brackets: `(مرحبا)` — mirrored correctly, not crossed
- [ ] A two-line paragraph: the second line starts on the right
- [ ] A choice list: every row aligns right, with the indicator on the right

---

## What this module deliberately does not do

- **It does not shape glyphs.** That is the renderer's job (HarfBuzz in Slate).
- **It does not translate.** It makes translated text display correctly.
- **It is not a full UBA implementation.** `ToVisualOrder` covers run ordering,
  weak digits, and paired punctuation — the cases that break in game dialogue. For
  full conformance, use `ApplyDirectionalIsolates` and let a compliant renderer do it.

Stating the boundary is deliberate: a library that claims more than it does is a
library that generates support tickets.
