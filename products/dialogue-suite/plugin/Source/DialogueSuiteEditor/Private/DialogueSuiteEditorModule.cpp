// Copyright (c) 2026. All Rights Reserved.

#include "DialogueSuiteEditorModule.h"
#include "DialogueTypeActions.h"
#include "DialogueAssetEditorToolkit.h"
#include "DialogueTypes.h"

#include "AssetToolsModule.h"
#include "IAssetTools.h"
#include "Modules/ModuleManager.h"
#include "ToolMenus.h"
#include "Framework/Commands/UIAction.h"
#include "HAL/PlatformProcess.h"
#include "Misc/Paths.h"

#define LOCTEXT_NAMESPACE "DialogueSuiteEditor"

IMPLEMENT_MODULE(FDialogueSuiteEditorModule, DialogueSuiteEditor)

void FDialogueSuiteEditorModule::StartupModule()
{
	RegisterAssetTools();
	RegisterMenus();
}

void FDialogueSuiteEditorModule::ShutdownModule()
{
	UnregisterAssetTools();

	// Only the owner is unregistered: the startup callback was created as an
	// anonymous lambda in RegisterMenus, so there is no 'this' handle to remove.
	UToolMenus::UnregisterOwner(this);
}

void FDialogueSuiteEditorModule::RegisterAssetTools()
{
	IAssetTools& AssetTools = FModuleManager::LoadModuleChecked<FAssetToolsModule>("AssetTools").Get();

	TSharedRef<FDialogueAssetTypeActions> Actions = MakeShared<FDialogueAssetTypeActions>();
	AssetTools.RegisterAssetTypeActions(Actions);
	RegisteredAssetActions.Add(Actions);
}

void FDialogueSuiteEditorModule::UnregisterAssetTools()
{
	if (FModuleManager::Get().IsModuleLoaded("AssetTools"))
	{
		IAssetTools& AssetTools = FModuleManager::GetModuleChecked<FAssetToolsModule>("AssetTools").Get();
		for (const TSharedPtr<IAssetTypeActions>& Action : RegisteredAssetActions)
		{
			if (Action.IsValid())
			{
				AssetTools.UnregisterAssetTypeActions(Action.ToSharedRef());
			}
		}
	}
	RegisteredAssetActions.Reset();
}

void FDialogueSuiteEditorModule::RegisterMenus()
{
	UToolMenus::RegisterStartupCallback(FSimpleMulticastDelegate::FDelegate::CreateLambda([]()
	{
		FToolMenuOwnerScoped OwnerScoped(FName(TEXT("DialogueSuiteEditor")));

		UToolMenu* Menu = UToolMenus::Get()->ExtendMenu("LevelEditor.MainMenu.Tools");
		if (!Menu)
		{
			return;
		}

		FToolMenuSection& Section = Menu->AddSection(
			"DialogueSuiteSection", LOCTEXT("DialogueSuiteSection", "Dialogue Suite"));

		Section.AddMenuEntry(
			"DialogueSuiteDocs",
			LOCTEXT("OpenDocs", "Dialogue Suite: Documentation"),
			LOCTEXT("OpenDocsTip", "Open the online documentation"),
			FSlateIcon(),
			FUIAction(FExecuteAction::CreateLambda([]()
			{
				FPlatformProcess::LaunchURL(
					TEXT("https://github.com/dawshamoney/FAST-DOLLARS/blob/main/products/dialogue-suite/docs/docs/index.md"),
					nullptr, nullptr);
			})));

		Section.AddMenuEntry(
			"DialogueSuiteOpenFolder",
			LOCTEXT("OpenPluginFolder", "Dialogue Suite: Open Plugin Folder"),
			LOCTEXT("OpenPluginFolderTip", "Show the plugin content and sample dialogues on disk"),
			FSlateIcon(),
			FUIAction(FExecuteAction::CreateLambda([]()
			{
				const FString SampleDir = FPaths::Combine(
					FPaths::ProjectPluginsDir(), TEXT("DialogueSuite/Content/Dialogue"));
				FPlatformProcess::ExploreFolder(*SampleDir);
			})));
	}));
}

void FDialogueSuiteEditorModule::OpenDialogueEditor(UDialogueAsset* Asset)
{
	if (!Asset)
	{
		return;
	}

	TSharedRef<FDialogueAssetEditorToolkit> NewEditor = MakeShared<FDialogueAssetEditorToolkit>();
	NewEditor->InitDialogueEditor(EToolkitMode::Standalone, TSharedPtr<IToolkitHost>(), Asset);
}

#undef LOCTEXT_NAMESPACE
