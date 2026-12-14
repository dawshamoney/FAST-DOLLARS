// Copyright (c) 2026. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "AssetTypeActions_Base.h"

class UDialogueAsset;

/** Adds "Open in Dialogue Suite" to the Content Browser and a Create entry. */
class FDialogueAssetTypeActions : public FAssetTypeActions_Base
{
public:
	virtual FText GetName() const override;
	virtual FColor GetTypeColor() const override;
	virtual UClass* GetSupportedClass() const override;
	virtual uint32 GetCategories() override;
	virtual void OpenAssetEditor(const TArray<UObject*>& InObjects,
		class TSharedPtr<class IToolkitHost> EditWithinLevelEditor) override;
};
