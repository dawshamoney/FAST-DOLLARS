// Copyright (c) 2026. All Rights Reserved.
// A text-first node list. Deliberately not a node graph: writers ship faster
// in a table, and it costs the customer zero learning curve.

#pragma once

#include "CoreMinimal.h"
#include "Widgets/SCompoundWidget.h"
#include "Widgets/Views/SListView.h"
#include "DialogueTypes.h"

class UDialogueAsset;

DECLARE_DELEGATE_OneParam(FOnDialogueNodeSelected, FName /*NodeId*/);
DECLARE_DELEGATE(FOnDialogueListChanged);

class SDialogueGraphEditor : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(SDialogueGraphEditor) {}
		SLATE_ARGUMENT(UDialogueAsset*, Asset)
		SLATE_EVENT(FOnDialogueNodeSelected, OnNodeSelected)
		SLATE_EVENT(FOnDialogueListChanged, OnListChanged)
	SLATE_END_ARGS()

	void Construct(const FArguments& InArgs);

	/** Rebuilds the list from the asset. */
	void Refresh();

	FName GetSelectedNodeId() const { return SelectedNodeId; }
	void SetSelectedNodeId(FName InId);

private:
	void RebuildItems();

	TSharedRef<ITableRow> OnGenerateRow(TSharedPtr<FDialogueNode> Item, const TSharedRef<STableViewBase>& OwnerTable);
	void OnSelectionChanged(TSharedPtr<FDialogueNode> Item, ESelectInfo::Type SelectInfo);

	UDialogueAsset* Asset = nullptr;
	TArray<TSharedPtr<FDialogueNode>> Items;
	TSharedPtr<SListView<TSharedPtr<FDialogueNode>>> ListView;
	FName SelectedNodeId;

	FOnDialogueNodeSelected OnNodeSelected;
	FOnDialogueListChanged OnListChanged;
};
