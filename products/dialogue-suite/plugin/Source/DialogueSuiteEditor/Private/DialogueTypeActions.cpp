// Copyright (c) 2026. All Rights Reserved.

#include "DialogueTypeActions.h"
#include "DialogueTypes.h"
#include "DialogueSuiteEditorModule.h"
#include "AssetTypeCategories.h"

FText FDialogueAssetTypeActions::GetName() const
{
	return NSLOCTEXT("DialogueSuiteEditor", "DialogueAssetName", "Dialogue");
}

FColor FDialogueAssetTypeActions::GetTypeColor() const
{
	return FColor(120, 200, 255);
}

UClass* FDialogueAssetTypeActions::GetSupportedClass() const
{
	return UDialogueAsset::StaticClass();
}

uint32 FDialogueAssetTypeActions::GetCategories()
{
	return EAssetTypeCategories::Gameplay;
}

void FDialogueAssetTypeActions::OpenAssetEditor(
	const TArray<UObject*>& InObjects,
	TSharedPtr<IToolkitHost> EditWithinLevelEditor)
{
	// One tab per asset; the toolkit itself decides standalone vs world-centric.
	for (UObject* Object : InObjects)
	{
		if (UDialogueAsset* Asset = Cast<UDialogueAsset>(Object))
		{
			FDialogueSuiteEditorModule::OpenDialogueEditor(Asset);
		}
	}
}
