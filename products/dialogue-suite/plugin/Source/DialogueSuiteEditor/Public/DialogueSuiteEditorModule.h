// Copyright (c) 2026. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "Modules/ModuleInterface.h"
#include "Toolkits/AssetEditorToolkit.h"
#include "AssetTypeActions_Base.h"

class UDialogueAsset;
class IAssetTypeActions;

/**
 * Registers the Dialogue asset actions: a custom editor tab and the
 * Import/Export CSV commands in the Tools menu and asset context menu.
 */
class FDialogueSuiteEditorModule : public IModuleInterface
{
public:
	virtual void StartupModule() override;
	virtual void ShutdownModule() override;

	/** Opens the dialogue asset in its custom editor. */
	static void OpenDialogueEditor(UDialogueAsset* Asset);

private:
	void RegisterAssetTools();
	void UnregisterAssetTools();
	void RegisterMenus();

	TArray<TSharedPtr<IAssetTypeActions>> RegisteredAssetActions;
};
