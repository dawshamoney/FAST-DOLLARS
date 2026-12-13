// Copyright (c) 2026. All Rights Reserved.

#include "DialogueSaveGame.h"
#include "Kismet/GameplayStatics.h"

const FString UDialogueSaveGame::DefaultSlot = TEXT("DialogueSuite");

UDialogueSaveGame* UDialogueSaveGame::Create(const FDialogueRuntimeState& InState)
{
	UDialogueSaveGame* Save = NewObject<UDialogueSaveGame>();
	if (Save)
	{
		Save->State = InState;
	}
	return Save;
}

bool UDialogueSaveGame::SaveToSlot(const FDialogueRuntimeState& InState, const FString& SlotName, int32 UserIndex)
{
	UDialogueSaveGame* Save = Create(InState);
	if (!Save)
	{
		return false;
	}
	return UGameplayStatics::SaveGameToSlot(Save, SlotName, UserIndex);
}

UDialogueSaveGame* UDialogueSaveGame::LoadFromSlot(const FString& SlotName, int32 UserIndex)
{
	if (!UGameplayStatics::DoesSaveGameExist(SlotName, UserIndex))
	{
		return nullptr;
	}
	return Cast<UDialogueSaveGame>(UGameplayStatics::LoadGameFromSlot(SlotName, UserIndex));
}
