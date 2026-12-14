// Copyright (c) 2026. All Rights Reserved.

#include "DialogueChoiceButton.h"
#include "Components/ButtonSlot.h"

void UDialogueChoiceButton::SynchronizeProperties()
{
	Super::SynchronizeProperties();

	// Idempotent: only bind once, even if the widget tree re-syncs.
	OnClicked.RemoveDynamic(this, &UDialogueChoiceButton::HandleClicked);
	OnClicked.AddDynamic(this, &UDialogueChoiceButton::HandleClicked);
}

void UDialogueChoiceButton::HandleClicked()
{
	if (ChoiceIndex != INDEX_NONE)
	{
		OnChoiceClicked.Broadcast(ChoiceIndex);
	}
}
