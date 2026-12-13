// Copyright (c) 2026. All Rights Reserved.

#include "DialogueAssetEditorToolkit.h"
#include "SDialogueGraphEditor.h"
#include "DialogueTypes.h"
#include "DialogueImportExport.h"

#include "Framework/Commands/UICommandList.h"
#include "Framework/MultiBox/MultiBoxExtender.h"
#include "Misc/Paths.h"
#include "Framework/MultiBox/MultiBoxBuilder.h"
#include "Misc/MessageDialog.h"
#include "Misc/ScopedSlowTask.h"
#include "PropertyEditorModule.h"
#include "IDetailsView.h"
#include "Modules/ModuleManager.h"
#include "Widgets/Docking/SDockTab.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/SBoxPanel.h"
#include "Styling/AppStyle.h"
#include "DesktopPlatformModule.h"
#include "IDesktopPlatform.h"
#include "Framework/Application/SlateApplication.h"
#include "ScopedTransaction.h"
#include "Misc/TransactionObjectEvent.h"

#define LOCTEXT_NAMESPACE "DialogueSuiteEditor"

const FName FDialogueAssetEditorToolkit::NodesTabId(TEXT("DialogueSuite_Nodes"));
const FName FDialogueAssetEditorToolkit::DetailsTabId(TEXT("DialogueSuite_Details"));

void FDialogueAssetEditorToolkit::InitDialogueEditor(
	const EToolkitMode::Type Mode,
	const TSharedPtr<IToolkitHost>& InitToolkitHost,
	UDialogueAsset* InAsset)
{
	Asset = InAsset;

	ToolkitCommands = MakeShared<FUICommandList>();

	TSharedRef<FTabManager::FLayout> Layout = FTabManager::NewLayout("DialogueSuiteEditorLayout_v1");
	Layout->AddArea
		(
			FTabManager::NewPrimaryArea()
			->SetOrientation(Orient_Horizontal)
			->Split
			(
				FTabManager::NewStack()
				->SetSizeCoefficient(0.6f)
				->AddTab(NodesTabId, ETabState::OpenedTab)
			)
			->Split
			(
				FTabManager::NewStack()
				->SetSizeCoefficient(0.4f)
				->AddTab(DetailsTabId, ETabState::OpenedTab)
			)
		);

	FAssetEditorToolkit::InitAssetEditor(
		Mode, InitToolkitHost, FName(TEXT("DialogueSuiteEditor")), Layout,
		/*bCreateDefaultStandaloneMenu*/ true,
		/*bCreateDefaultToolbar*/ true,
		InAsset);
}

void FDialogueAssetEditorToolkit::RegisterTabSpawners(const TSharedRef<FTabManager>& InTabManager)
{
	WorkspaceMenuCategory = InTabManager->AddLocalWorkspaceMenuCategory(
		LOCTEXT("WorkspaceMenu_DialogueSuite", "Dialogue Editor"));

	FAssetEditorToolkit::RegisterTabSpawners(InTabManager);

	InTabManager->RegisterTabSpawner(NodesTabId,
		FOnSpawnTab::CreateSP(this, &FDialogueAssetEditorToolkit::SpawnTab_Nodes))
		.SetDisplayName(LOCTEXT("NodesTab", "Nodes"))
		.SetGroup(WorkspaceMenuCategory.ToSharedRef());

	InTabManager->RegisterTabSpawner(DetailsTabId,
		FOnSpawnTab::CreateSP(this, &FDialogueAssetEditorToolkit::SpawnTab_Details))
		.SetDisplayName(LOCTEXT("DetailsTab", "Node Details"))
		.SetGroup(WorkspaceMenuCategory.ToSharedRef());
}

void FDialogueAssetEditorToolkit::UnregisterTabSpawners(const TSharedRef<FTabManager>& InTabManager)
{
	FAssetEditorToolkit::UnregisterTabSpawners(InTabManager);
	InTabManager->UnregisterTabSpawner(NodesTabId);
	InTabManager->UnregisterTabSpawner(DetailsTabId);
}

TSharedRef<SDockTab> FDialogueAssetEditorToolkit::SpawnTab_Nodes(const FSpawnTabArgs& Args)
{
	return SNew(SDockTab)
		.Label(LOCTEXT("NodesTabLabel", "Nodes"))
		[
			SNew(SVerticalBox)
			+ SVerticalBox::Slot().AutoHeight().Padding(4.f)
			[
				BuildToolbar()
			]
			+ SVerticalBox::Slot().FillHeight(1.f)
			[
				SAssignNew(NodesWidget, SDialogueGraphEditor)
				.Asset(Asset)
				.OnNodeSelected_Lambda([this](FName NodeId)
				{
					SetSelectedNodeId(NodeId);
					OnSelectionChanged();
				})
			]
		];
}

TSharedRef<SDockTab> FDialogueAssetEditorToolkit::SpawnTab_Details(const FSpawnTabArgs& Args)
{
	FPropertyEditorModule& PropertyEditor = FModuleManager::LoadModuleChecked<FPropertyEditorModule>("PropertyEditor");

	FDetailsViewArgs DetailsArgs;
	DetailsArgs.bAllowSearch = true;
	DetailsArgs.bHideSelectionTip = true;
	DetailsArgs.NameAreaSettings = FDetailsViewArgs::HideNameArea;

	DetailsView = PropertyEditor.CreateDetailView(DetailsArgs);

	// Show the whole asset; the user can drill into the node array.
	DetailsView->SetObject(Asset);

	return SNew(SDockTab)
		.Label(LOCTEXT("DetailsTabLabel", "Node Details"))
		[
			DetailsView.ToSharedRef()
		];
}

TSharedRef<SWidget> FDialogueAssetEditorToolkit::BuildToolbar()
{
	FToolBarBuilder Builder(ToolkitCommands, FMultiBoxCustomization::None);
	Builder.AddToolBarButton(
		FUIAction(FExecuteAction::CreateSP(this, &FDialogueAssetEditorToolkit::AddNode)),
		NAME_None, LOCTEXT("AddNode", "Add Node"), LOCTEXT("AddNodeTip", "Append a blank node"));
	Builder.AddToolBarButton(
		FUIAction(FExecuteAction::CreateSP(this, &FDialogueAssetEditorToolkit::DeleteSelectedNode)),
		NAME_None, LOCTEXT("DelNode", "Delete"), LOCTEXT("DelNodeTip", "Delete the selected node"));
	Builder.AddSeparator();
	Builder.AddToolBarButton(
		FUIAction(FExecuteAction::CreateSP(this, &FDialogueAssetEditorToolkit::ValidateAsset)),
		NAME_None, LOCTEXT("Validate", "Validate"), LOCTEXT("ValidateTip", "Check for broken flows"));
	Builder.AddToolBarButton(
		FUIAction(FExecuteAction::CreateSP(this, &FDialogueAssetEditorToolkit::ExportCSV)),
		NAME_None, LOCTEXT("Export", "Export CSV"), LOCTEXT("ExportTip", "Write this dialogue to CSV"));
	Builder.AddToolBarButton(
		FUIAction(FExecuteAction::CreateSP(this, &FDialogueAssetEditorToolkit::ImportCSV)),
		NAME_None, LOCTEXT("Import", "Import CSV"), LOCTEXT("ImportTip", "Replace nodes from CSV"));

	return Builder.MakeWidget();
}

void FDialogueAssetEditorToolkit::OnSelectionChanged()
{
	// Details view shows the whole asset; selecting a row scrolls the array.
	// Kept simple on purpose: one panel, no hidden state.
	if (DetailsView.IsValid())
	{
		DetailsView->SetObject(Asset, true);
	}
}

void FDialogueAssetEditorToolkit::AddNode()
{
	if (!Asset)
	{
		return;
	}
	const FScopedTransaction Transaction(LOCTEXT("AddNodeTxn", "Add Dialogue Node"));
	Asset->Modify();

	FDialogueNode NewNode;
	NewNode.NodeId = FName(*FString::Printf(TEXT("N_%03d"), Asset->Nodes.Num() + 1));
	NewNode.NodeType = EDialogueNodeType::Line;
	NewNode.Text = FText::FromString(TEXT("New line"));

	Asset->Nodes.Add(NewNode);
	if (Asset->StartNodeId.IsNone())
	{
		Asset->StartNodeId = NewNode.NodeId;
	}

	Refresh();
}

void FDialogueAssetEditorToolkit::DeleteSelectedNode()
{
	if (!Asset || !NodesWidget.IsValid())
	{
		return;
	}
	const FName Target = SelectedNodeId;
	if (Target.IsNone())
	{
		return;
	}

	const FScopedTransaction Transaction(LOCTEXT("DelNodeTxn", "Delete Dialogue Node"));
	Asset->Modify();

	Asset->Nodes.RemoveAll([Target](const FDialogueNode& Node) { return Node.NodeId == Target; });

	// Repoint anything that referenced it so the asset never ships broken.
	for (FDialogueNode& Node : Asset->Nodes)
	{
		if (Node.NextNodeId == Target) { Node.NextNodeId = NAME_None; }
		for (FDialogueChoice& Choice : Node.Choices)
		{
			if (Choice.TargetNodeId == Target) { Choice.TargetNodeId = NAME_None; }
		}
	}
	if (Asset->StartNodeId == Target)
	{
		Asset->StartNodeId = Asset->Nodes.Num() > 0 ? Asset->Nodes[0].NodeId : NAME_None;
	}

	SelectedNodeId = NAME_None;
	Refresh();
}

void FDialogueAssetEditorToolkit::ValidateAsset()
{
	if (!Asset)
	{
		return;
	}
	const TArray<FString> Problems = Asset->Validate();
	if (Problems.Num() == 0)
	{
		FMessageDialog::Open(EAppMsgType::Ok,
			LOCTEXT("ValidateOk", "No problems found. This dialogue is ready to ship."));
		return;
	}

	FString Message = FString::Printf(TEXT("%d problem(s) found:\n\n"), Problems.Num());
	for (const FString& Problem : Problems)
	{
		Message += TEXT(" • ") + Problem + TEXT("\n");
	}
	FMessageDialog::Open(EAppMsgType::Ok, FText::FromString(Message));
}

void FDialogueAssetEditorToolkit::ExportCSV()
{
	if (!Asset)
	{
		return;
	}

	IDesktopPlatform* Desktop = FDesktopPlatformModule::Get();
	if (!Desktop)
	{
		return;
	}
	const void* ParentWindow = FSlateApplication::Get().FindBestParentWindowHandleForDialogs(nullptr);

	TArray<FString> Files;
	const bool bPicked = Desktop->SaveFileDialog(
		ParentWindow,
		TEXT("Export Dialogue to CSV"),
		FPaths::ProjectContentDir(),
		Asset->GetName() + TEXT(".csv"),
		TEXT("CSV Files (*.csv)|*.csv"),
		EFileDialogFlags::None,
		Files);

	if (bPicked && Files.Num() > 0)
	{
		const bool bOk = DialogueSuite::ExportToFile(Asset, Files[0]);
		FMessageDialog::Open(EAppMsgType::Ok,
			bOk ? FText::FromString(TEXT("Exported successfully."))
			    : FText::FromString(TEXT("Export failed. Check the Output Log.")));
	}
}

void FDialogueAssetEditorToolkit::ImportCSV()
{
	if (!Asset)
	{
		return;
	}

	IDesktopPlatform* Desktop = FDesktopPlatformModule::Get();
	if (!Desktop)
	{
		return;
	}
	const void* ParentWindow = FSlateApplication::Get().FindBestParentWindowHandleForDialogs(nullptr);

	TArray<FString> Files;
	const bool bPicked = Desktop->OpenFileDialog(
		ParentWindow,
		TEXT("Import Dialogue from CSV"),
		FPaths::ProjectContentDir(),
		TEXT(""),
		TEXT("CSV Files (*.csv)|*.csv"),
		EFileDialogFlags::None,
		Files);

	if (!bPicked || Files.Num() == 0)
	{
		return;
	}

	const FScopedTransaction Transaction(LOCTEXT("ImportCSVTxn", "Import Dialogue CSV"));
	Asset->Modify();

	const DialogueSuite::FImportResult Result = DialogueSuite::ImportFromFile(Asset, Files[0]);

	FString Message = FString::Printf(TEXT("Imported %d node(s).\n"), Result.NodesImported);
	if (Result.Errors.Num() > 0)
	{
		Message += FString::Printf(TEXT("\nErrors (%d):\n"), Result.Errors.Num());
		for (const FString& E : Result.Errors) { Message += TEXT(" • ") + E + TEXT("\n"); }
	}
	if (Result.Warnings.Num() > 0)
	{
		Message += FString::Printf(TEXT("\nWarnings (%d):\n"), Result.Warnings.Num());
		for (const FString& W : Result.Warnings) { Message += TEXT(" • ") + W + TEXT("\n"); }
	}

	FMessageDialog::Open(EAppMsgType::Ok, FText::FromString(Message));
	Refresh();
}

void FDialogueAssetEditorToolkit::Refresh()
{
	if (NodesWidget.IsValid())
	{
		NodesWidget->Refresh();
	}
	if (DetailsView.IsValid())
	{
		DetailsView->SetObject(Asset, true);
	}
}

FName FDialogueAssetEditorToolkit::GetToolkitFName() const
{
	return FName(TEXT("DialogueSuiteEditor"));
}

FText FDialogueAssetEditorToolkit::GetBaseToolkitName() const
{
	return LOCTEXT("AppLabel", "Dialogue Suite Editor");
}

FString FDialogueAssetEditorToolkit::GetWorldCentricTabPrefix() const
{
	return TEXT("Dialogue ");
}

FLinearColor FDialogueAssetEditorToolkit::GetWorldCentricTabColorScale() const
{
	return FLinearColor::White;
}

#undef LOCTEXT_NAMESPACE
