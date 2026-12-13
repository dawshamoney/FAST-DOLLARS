# Export all dialogues to CSV at once

The editor toolbar exports one asset at a time. For a bulk pass, use an editor utility:

```cpp
// Editor Utility Widget or a commandlet
void ExportAllDialogues(const FString& OutputDir)
{
    const FString SearchPath = TEXT("/Game/Dialogue");

    TArray<FAssetData> Assets;
    FARFilter Filter;
    Filter.ClassPaths.Add(UDialogueAsset::StaticClass()->GetClassPathName());
    Filter.PackagePaths.Add(FName(*SearchPath));
    Filter.bRecursivePaths = true;

    AssetRegistryModule.Get().GetAssets(Filter, Assets);

    for (const FAssetData& Data : Assets)
    {
        UDialogueAsset* Asset = Cast<UDialogueAsset>(Data.GetAsset());
        const FString Path = FPaths::Combine(OutputDir, Asset->GetName() + TEXT(".csv"));
        DialogueSuite::ExportToFile(Asset, Path);
    }
}
```

Assign the same job to your translation vendor: they get a folder of CSVs, no editor
required.
