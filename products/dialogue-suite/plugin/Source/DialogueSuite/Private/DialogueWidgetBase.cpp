// Copyright (c) 2026. All Rights Reserved.

#include "DialogueWidgetBase.h"
#include "DialogueChoiceButton.h"
#include "DialogueRunner.h"
#include "DialogueTextDirection.h"

#include "Blueprint/WidgetTree.h"
#include "Input/Reply.h"
#include "Input/Events.h"
#include "Components/TextBlock.h"
#include "Components/Image.h"
#include "Components/VerticalBox.h"
#include "Components/VerticalBoxSlot.h"
#include "Components/Button.h"
#include "Components/Border.h"
#include "Components/Overlay.h"
#include "Components/OverlaySlot.h"
#include "Styling/CoreStyle.h"
#include "Kismet/GameplayStatics.h"
#include "GameFramework/PlayerController.h"
#include "Engine/Texture2D.h"

void UDialogueWidgetBase::NativeConstruct()
{
	Super::NativeConstruct();

	if (!bAutoBindToPlayerController)
	{
		return;
	}

	if (APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0))
	{
		if (UDialogueRunner* Found = PC->FindComponentByClass<UDialogueRunner>())
		{
			BindRunner(Found);
		}
	}
}

void UDialogueWidgetBase::NativeDestruct()
{
	UnbindRunner();
	Super::NativeDestruct();
}

FReply UDialogueWidgetBase::NativeOnKeyDown(const FGeometry& InGeometry, const FKeyEvent& InKeyEvent)
{
	if (IsDialogueActive() && InKeyEvent.GetKey() == AdvanceKey)
	{
		AdvanceLine();
		return FReply::Handled();
	}
	return Super::NativeOnKeyDown(InGeometry, InKeyEvent);
}

void UDialogueWidgetBase::BindRunner(UDialogueRunner* InRunner)
{
	if (!InRunner || Runner == InRunner)
	{
		return;
	}

	UnbindRunner();
	Runner = InRunner;

	Runner->OnLineShown.AddDynamic(this, &UDialogueWidgetBase::HandleLineShown);
	Runner->OnChoicesShown.AddUObject(this, &UDialogueWidgetBase::HandleChoicesShown);
	Runner->OnDialogueFinished.AddDynamic(this, &UDialogueWidgetBase::HandleFinished);

	if (bBuildFallbackUI)
	{
		BuildFallbackUI();
	}
}

void UDialogueWidgetBase::UnbindRunner()
{
	if (Runner)
	{
		Runner->OnLineShown.RemoveDynamic(this, &UDialogueWidgetBase::HandleLineShown);
		Runner->OnChoicesShown.RemoveAll(this);
		Runner->OnDialogueFinished.RemoveDynamic(this, &UDialogueWidgetBase::HandleFinished);
	}
	Runner = nullptr;
}

bool UDialogueWidgetBase::IsDialogueActive() const
{
	return Runner && Runner->IsRunning();
}

void UDialogueWidgetBase::AdvanceLine()
{
	if (Runner)
	{
		Runner->Advance();
	}
}

void UDialogueWidgetBase::PickChoice(int32 AvailableIndex)
{
	if (Runner)
	{
		Runner->SelectChoice(AvailableIndex);
	}
}

// ------------------------------------------------------------------ Event handlers

void UDialogueWidgetBase::HandleLineShown(FText Speaker, FText Text, UTexture2D* Portrait, bool bIsRTL)
{
	bCurrentLineRTL = bIsRTL;
	SetVisibility(ESlateVisibility::SelfHitTestInvisible);

	if (SpeakerText)
	{
		SpeakerText->SetText(Speaker);
		// RTL: align the speaker name the way the language reads.
		if (bIsRTL)
		{
			SpeakerText->SetJustification(ETextJustify::Right);
		}
		else
		{
			SpeakerText->SetJustification(ETextJustify::Left);
		}
	}

	if (LineText)
	{
		// The runtime already resolved direction; align accordingly.
		LineText->SetText(Text);
		LineText->SetJustification(bIsRTL ? ETextJustify::Right : ETextJustify::Left);
	}

	if (PortraitImage)
	{
		if (Portrait)
		{
			PortraitImage->SetBrushFromTexture(Portrait, false);
			PortraitImage->SetVisibility(ESlateVisibility::HitTestInvisible);
		}
		else
		{
			PortraitImage->SetVisibility(ESlateVisibility::Collapsed);
		}
	}

	// Clear stale choices when a plain line arrives.
	if (ChoiceContainer)
	{
		ChoiceContainer->ClearChildren();
		ChoiceButtons.Reset();
		CurrentAvailableChoices.Reset();
	}

	OnLineDisplayed(Speaker, Text, bIsRTL);
}

void UDialogueWidgetBase::HandleChoicesShown(const TArray<FDialogueChoice>& Available)
{
	CurrentAvailableChoices = Available;
	SetVisibility(ESlateVisibility::SelfHitTestInvisible);
	RebuildChoiceList(Available);
	OnChoicesRebuilt(Available.Num(), ChoiceButtons.Num() - Available.Num());
}

void UDialogueWidgetBase::HandleFinished(FName LastNodeId)
{
	if (ChoiceContainer)
	{
		ChoiceContainer->ClearChildren();
	}
	ChoiceButtons.Reset();
	CurrentAvailableChoices.Reset();

	OnConversationEnded(LastNodeId);
	SetVisibility(ESlateVisibility::Collapsed);
}

// ------------------------------------------------------------------ UI building

void UDialogueWidgetBase::BuildFallbackUI()
{
	if (bBuiltFallbackUI || !WidgetTree)
	{
		return;
	}
	bBuiltFallbackUI = true;

	// A designer-made Widget Blueprint owns its own layout. Never replace it —
	// silently swapping a customer's UI for ours is worse than doing nothing.
	if (LineText)
	{
		return;
	}

	if (WidgetTree->RootWidget)
	{
		UE_LOG(LogTemp, Warning,
			TEXT("[DialogueSuite] %s has a designer layout but no widget named 'LineText'. ")
			TEXT("Rename your text block to LineText (and optionally SpeakerText / ")
			TEXT("PortraitImage / ChoiceContainer) to bind it, or delete the root widget ")
			TEXT("to let the plugin build its default UI."),
			*GetName());
		return;
	}

	UBorder* Panel = WidgetTree->ConstructWidget<UBorder>(UBorder::StaticClass(), TEXT("DS_RootPanel"));
	Panel->SetPadding(FMargin(28.f, 20.f));
	Panel->SetBrushColor(FLinearColor(0.02f, 0.02f, 0.03f, 0.88f));

	UVerticalBox* Column = WidgetTree->ConstructWidget<UVerticalBox>(UVerticalBox::StaticClass(), TEXT("DS_Column"));
	Panel->SetContent(Column);

	// Speaker
	UTextBlock* Speaker = WidgetTree->ConstructWidget<UTextBlock>(UTextBlock::StaticClass(), TEXT("DS_Speaker"));
	Speaker->SetColorAndOpacity(FSlateColor(FLinearColor(1.f, 0.85f, 0.4f)));
	Speaker->SetFont(FCoreStyle::GetDefaultFontStyle("Bold", 22));
	Column->AddChildToVerticalBox(Speaker);
	SpeakerText = Speaker;

	// Line
	UTextBlock* Line = WidgetTree->ConstructWidget<UTextBlock>(UTextBlock::StaticClass(), TEXT("DS_Line"));
	Line->SetAutoWrapText(true);
	Line->SetFont(FCoreStyle::GetDefaultFontStyle("Regular", 20));
	if (UVerticalBoxSlot* LineSlot = Column->AddChildToVerticalBox(Line))
	{
		LineSlot->SetPadding(FMargin(0.f, 10.f, 0.f, 14.f));
	}
	LineText = Line;

	// Choices
	UVerticalBox* Choices = WidgetTree->ConstructWidget<UVerticalBox>(UVerticalBox::StaticClass(), TEXT("DS_Choices"));
	Column->AddChildToVerticalBox(Choices);
	ChoiceContainer = Choices;

	// Anchor the panel to the bottom of the screen without a designer layout.
	UOverlay* Overlay = WidgetTree->ConstructWidget<UOverlay>(UOverlay::StaticClass(), TEXT("DS_Overlay"));
	if (UOverlaySlot* PanelSlot = Overlay->AddChildToOverlay(Panel))
	{
		PanelSlot->SetHorizontalAlignment(HAlign_Fill);
		PanelSlot->SetVerticalAlignment(VAlign_Bottom);
		PanelSlot->SetPadding(FMargin(48.f, 0.f, 48.f, 48.f));
	}
	WidgetTree->RootWidget = Overlay;
}

void UDialogueWidgetBase::RebuildChoiceList(const TArray<FDialogueChoice>& Available)
{
	if (!ChoiceContainer || !WidgetTree)
	{
		return;
	}

	ChoiceContainer->ClearChildren();
	ChoiceButtons.Reset();

	TArray<FDialogueChoice> ToShow = Available;

	// Locked choices: appended greyed-out when the option is enabled.
	if (bShowLockedChoices && Runner)
	{
		const TArray<FDialogueChoice> All = Runner->GetAllChoices();
		for (const FDialogueChoice& Choice : All)
		{
			const bool bAvailable = Available.ContainsByPredicate(
				[&Choice](const FDialogueChoice& A) { return A.ChoiceId == Choice.ChoiceId; });
			if (!bAvailable && Choice.bShowWhenLocked)
			{
				ToShow.Add(Choice);
			}
		}
	}

	const int32 NumAvailable = Available.Num();

	for (int32 Index = 0; Index < ToShow.Num(); ++Index)
	{
		const FDialogueChoice& Choice = ToShow[Index];
		const bool bLocked = Index >= NumAvailable;

		UDialogueChoiceButton* Button = WidgetTree->ConstructWidget<UDialogueChoiceButton>(UDialogueChoiceButton::StaticClass());
		Button->SetBackgroundColor(bLocked
			? FLinearColor(0.1f, 0.1f, 0.1f, 0.6f)
			: FLinearColor(0.15f, 0.15f, 0.18f, 0.95f));

		FText Label = Choice.Text;
		if (bLocked && !Choice.LockedHint.IsEmpty())
		{
			Label = FText::FromString(
				FString::Printf(TEXT("%s  (%s)"), *Choice.Text.ToString(), *Choice.LockedHint.ToString()));
		}

		UTextBlock* Text = WidgetTree->ConstructWidget<UTextBlock>(UTextBlock::StaticClass());
		Text->SetText(Label);
		Text->SetAutoWrapText(true);
		Text->SetColorAndOpacity(FSlateColor(bLocked
			? FLinearColor(0.45f, 0.45f, 0.45f)
			: FLinearColor::White));

		// Direction: match the choice text, not the node text.
		const bool bChoiceRTL = DialogueSuite::IsTextRTLExtent(Choice.Text.ToString());
		Text->SetJustification(bChoiceRTL ? ETextJustify::Right : ETextJustify::Left);

		Button->AddChild(Text);
		Button->SetIsEnabled(!bLocked);

		if (!bLocked)
		{
			// The button carries its own index, so rebuilding the list can never
			// mismatch a click to the wrong row.
			Button->ChoiceIndex = Index;
			Button->OnChoiceClicked.AddDynamic(this, &UDialogueWidgetBase::OnChoiceClickedInternal);
		}

		if (UVerticalBoxSlot* Slot = ChoiceContainer->AddChildToVerticalBox(Button))
		{
			Slot->SetPadding(FMargin(0.f, 4.f));
		}

		ChoiceButtons.Add(Button);
	}
}

void UDialogueWidgetBase::OnChoiceClickedInternal_Implementation(int32 ChoiceIndex)
{
	PickChoice(ChoiceIndex);
}
