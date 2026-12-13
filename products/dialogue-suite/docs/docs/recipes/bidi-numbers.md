# Numbers appear reversed in Arabic

`50%` turning into `%50`, or `2024` into `4202`, means the renderer is applying a naive
full-string reversal instead of the Unicode Bidirectional Algorithm.

## Fix A — let the renderer do it (preferred)

```cpp
LineText->SetText(FText::FromString(
    DialogueSuite::ApplyDirectionalIsolates(LogicalText)));
```

This wraps Latin/digit runs in `U+2066 … U+2069`, which tells a compliant renderer to
keep them left-to-right inside the surrounding RTL flow.

## Fix B — reorder yourself

```cpp
LineText->SetText(FText::FromString(
    DialogueSuite::ToVisualOrder(LogicalText, /*bIsRTL*/ true)));
```

`ToVisualOrder` tokenises into RTL / LTR / digit runs, reverses run order, keeps digits
internally ordered, and mirrors paired brackets.

## Arabic-Indic digits

`٠١٢٣` and `0123` are different code points with different bidi classes. If you need to
force one form, convert the string before display — do not rely on the renderer.
