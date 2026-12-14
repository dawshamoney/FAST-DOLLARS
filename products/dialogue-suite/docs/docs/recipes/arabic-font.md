# Arabic font shows boxes

The default Unreal UI font (Roboto) has **no Arabic glyphs**. Boxes or blanks mean the
font is missing coverage — not that the text is wrong.

## Fix

1. Download **Noto Naskh Arabic** (SIL OFL licence, free to redistribute and embed).
2. Import the `.ttf` into `Content/Fonts/`.
3. Create a **Font** asset. Set the typeface to the Arabic font.
4. Add a **Fallback Font**: your existing Latin font (for Latin words in Arabic lines).
5. Assign that Font asset to your dialogue `TextBlock`s.

```cpp
LineText->SetFont(ArabicFontAsset);
```

## Checking which glyphs are missing

Unreal logs missing glyph warnings at load. In the Output Log, filter for
`LogSlate` and `Missing glyph`. If you see the Arabic code points listed there, it is
coverage — fix the font.

## Shaping

Arabic letters change shape depending on their neighbours (initial, medial, final,
isolated). Unreal 5.3+ shapes through HarfBuzz automatically. On older versions you may
see disconnected letters — that is engine-side and unrelated to dialogue logic.
