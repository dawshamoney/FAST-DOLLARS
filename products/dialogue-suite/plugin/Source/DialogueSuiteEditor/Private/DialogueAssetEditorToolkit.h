// Copyright (c) 2026. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "Toolkits/AssetEditorToolkit.h"
#include "Misc/NotifyHook.h"

class UDialogueAsset;
class SDialogueGraphEditor;
class IDetailsView;

/**
 * A deliberately small custom editor:
 *   - a node list on the left (fast for writers, better than a node graph for text)
 *   - a details panel on the right for the selected node
 *   - a toolbar with Validate / Export CSV / Import CSV
 *
 * A visual graph can be added later without touching the runtime.
 */
class FDialogueAssetEditorToolkit : public FAssetEditorToolkit, public FNotifyHook
{
public:
	void InitDialogueEditor(const EToolkitMode::Type Mode,
	                        const TSharedPtr<class IToolkitHost>& InitToolkitHost,
	                        UDialogueAsset* InAsset);

	UDialogueAsset* GetAsset() const { return Asset; }

	// FAssetEditorToolkit
	virtual void RegisterTabSpawners(const TSharedRef<class FTabManager>& InTabManager) override;
	virtual void UnregisterTabSpawners(const TSharedRef<class FTabManager>& InTabManager) override;
	virtual FName GetToolkitFName() const override;
	virtual FText GetBaseToolkitName() const override;
	virtual FString GetWorldCentricTabPrefix() const override;
	virtual FLinearColor GetWorldCentricTabColorScale() const override;

	/**
	 * Adapter for SDialogueGraphEditor, which hands us its own copy of the node
	 * list. Without this the list can never tell the toolkit what to delete.
	 */
	void SetSelectedNodeId(FName NodeId) { SelectedNodeId = NodeId; }

	FName GetSelectedNodeId() const { return SelectedNodeId; }

	/** Rebuilds the node list and details panel from the asset. */
	void Refresh();

	/** Adds a new blank node and selects it. */
	void AddNode();

	/** Deletes the selected node (with flow cleanup). */
	void DeleteSelectedNode();

	/** Runs validation and reports the problems. */
	void ValidateAsset();

	void ExportCSV();
	void ImportCSV();

private:
	TSharedRef<SDockTab> SpawnTab_Nodes(const FSpawnTabArgs& Args);
	TSharedRef<SDockTab> SpawnTab_Details(const FSpawnTabArgs& Args);
	TSharedRef<SWidget> BuildToolbar();
	void OnSelectionChanged();

	// No UPROPERTY: this class is not a UObject, so UHT rejects reflection macros
	// here. FAssetEditorToolkit keeps the edited objects alive for its lifetime.
	UDialogueAsset* Asset = nullptr;

	TSharedPtr<SDialogueGraphEditor> NodesWidget;
	TSharedPtr<IDetailsView> DetailsView;
	TSharedPtr<class FUICommandList> ToolkitCommands;

	/** Mirrored from the list widget on every selection change. */
	FName SelectedNodeId;

	static const FName NodesTabId;
	static const FName DetailsTabId;
};
