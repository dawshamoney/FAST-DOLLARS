# Switch language at runtime

```cpp
FInternationalization::Get().SetCurrentCulture(TEXT("ar"));
```

Then:

1. Reload the level or re-open the UI — `FText` resolves at display time, so existing
   widgets refresh on their next `SetText`.
2. Re-evaluate direction: `DialogueSuite::IsCurrentCultureRTL()` now returns `true`, so
   the next line the runner presents arrives with `bIsRTL = true`.

**Priority order used by the plugin:**
`node.bForceRTL` → `IsCurrentCultureRTL()` → `IsTextRTLExtent(text)`.

**Font check:** switching to `ar` with a Latin-only font produces boxes. See
[Arabic font](arabic-font.md).
