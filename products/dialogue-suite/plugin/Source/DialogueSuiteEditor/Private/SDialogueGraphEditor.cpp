// Copyright (c) 2026. All Rights Reserved.

#include "SDialogueGraphEditor.h"
#include "DialogueTypes.h"
#include "Widgets/Views/SListView.h"
#include "Widgets/Views/STableRow.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Text/STextBlock.h"
#include "Widgets/SBoxPanel.h"
#include "Styling/AppStyle.h"

void SDialogueGraphEditor::Construct(const FArguments& InArgs)
{
	Asset = InArgs._Asset;
	OnNodeSelected = InArgs._OnNodeSelected;
	OnListChanged = InArgs._OnListChanged;

	ChildSlot
	[
		SNew(SBorder)
		.BorderImage(FAppStyle::GetBrush("ToolPanel.GroupBorder"))
		.Padding(4.f)
		[
			SNew(SVerticalBox)

			+ SVerticalBox::Slot()
			.AutoHeight()
			.Padding(2.f)
			[
				SNew(STextBlock)
				.Text(FText::FromString(TEXT("Nodes (click to edit)")))
				.Font(FAppStyle::GetFontStyle("BoldFont"))
			]

			+ SVerticalBox::Slot()
			.FillHeight(1.f)
			[
				SAssignNew(ListView, SListView<TSharedPtr<FDialogueNode>>)
				.ListItemsSource(&Items)
				.OnGenerateRow(this, &SDialogueGraphEditor::OnGenerateRow)
				.OnSelectionChanged(this, &SDialogueGraphEditor::OnSelectionChanged)
				.SelectionMode(ESelectionMode::Single)
			]
		]
	];

	Refresh();
}

void SDialogueGraphEditor::Refresh()
{
	RebuildItems();
	if (ListView.IsValid())
	{
		ListView->RequestListRefresh();
	}
}

void SDialogueGraphEditor::RebuildItems()
{
	Items.Reset();
	if (!Asset)
	{
		return;
	}
	for (FDialogueNode& Node : Asset->Nodes)
	{
		Items.Add(MakeShared<FDialogueNode>(Node));
	}
}

TSharedRef<ITableRow> SDialogueGraphEditor::OnGenerateRow(
	TSharedPtr<FDialogueNode> Item, const TSharedRef<STableViewBase>& OwnerTable)
{
	const FString Id = Item->NodeId.ToString();
	// Explicit enum type: the one-argument overload cannot deduce UEnum here.
	static const UEnum* NodeTypeEnum = StaticEnum<EDialogueNodeType>();
	const FString TypeStr = NodeTypeEnum
		? NodeTypeEnum->GetDisplayNameTextByValue(static_cast<int64>(Item->NodeType)).ToString()
		: TEXT("Line");
	const FString Preview = Item->Text.ToString().Left(48);

	return SNew(STableRow<TSharedPtr<FDialogueNode>>, OwnerTable)
		[
			SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().AutoWidth().Padding(2.f)
			[
				SNew(STextBlock)
				.Text(FText::FromString(FString::Printf(TEXT("%-16s"), *Id)))
				.Font(FAppStyle::GetFontStyle("MonospacedFont"))
			]
			+ SHorizontalBox::Slot().AutoWidth().Padding(4.f)
			[
				SNew(STextBlock)
				.Text(FText::FromString(TypeStr))
				.ColorAndOpacity(FLinearColor(0.6f, 0.8f, 1.f))
			]
			+ SHorizontalBox::Slot().FillWidth(1.f).Padding(4.f)
			[
				SNew(STextBlock)
				.Text(FText::FromString(Preview))
				.ColorAndOpacity(FLinearColor(0.75f, 0.75f, 0.75f))
			]
		];
}

void SDialogueGraphEditor::OnSelectionChanged(TSharedPtr<FDialogueNode> Item, ESelectInfo::Type SelectInfo)
{
	if (!Item.IsValid())
	{
		return;
	}
	SelectedNodeId = Item->NodeId;
	OnNodeSelected.ExecuteIfBound(SelectedNodeId);
}

void SDialogueGraphEditor::SetSelectedNodeId(FName InId)
{
	SelectedNodeId = InId;
	if (!ListView.IsValid())
	{
		return;
	}
	for (const TSharedPtr<FDialogueNode>& Item : Items)
	{
		if (Item.IsValid() && Item->NodeId == InId)
		{
			ListView->SetSelection(Item);
			break;
		}
	}
}
