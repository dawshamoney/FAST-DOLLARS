# Typewriter effect

```cpp
void UMyDialogueUI::OnLine(FText Speaker, FText Line, UTexture2D* Portrait, bool bIsRTL)
{
    FullText = Line.ToString();
    ShownChars = 0;
    LineText->SetText(FText::GetEmpty());
    GetWorld()->GetTimerManager().SetTimer(
        TypeTimer, this, &UMyDialogueUI::TickTypewriter, 0.03f, true);
}

void UMyDialogueUI::TickTypewriter()
{
    if (ShownChars >= FullText.Len())
    {
        GetWorld()->GetTimerManager().ClearTimer(TypeTimer);
        return;
    }
    ++ShownChars;
    LineText->SetText(FText::FromString(FullText.Left(ShownChars)));
}
```

**Cancel on click** — this is the behaviour every player expects:
```cpp
void UMyDialogueUI::Advance()
{
    if (ShownChars < FullText.Len())   // still typing → finish the line
    {
        ShownChars = FullText.Len();
        LineText->SetText(FText::FromString(FullText));
        return;
    }
    Runner->Advance();                 // already complete → next line
}
```

**RTL note:** reveal *characters*, not bytes. Arabic combining marks are separate code
points; revealing one at a time can briefly detach a diacritic. If it flickers in
Arabic, reveal in steps of 2, or reveal by grapheme cluster.
