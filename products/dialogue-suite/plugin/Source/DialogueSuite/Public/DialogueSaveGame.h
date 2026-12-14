// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — Save game integration.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "DialogueRuntimeState.h"
#include "DialogueSaveGame.generated.h"

/**
 * Optional save-game payload for dialogue state.
 *
 * Use this when the game does not already have its own save system.
 * If you do have one, just serialize FDialogueRuntimeState into your own
 * save object — the struct has no pointers and needs no custom serialization.
 */
UCLASS(BlueprintType)
class DIALOGUESUITE_API UDialogueSaveGame : public USaveGame
{
	GENERATED_BODY()

public:
	static const FString DefaultSlot;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Dialogue Save")
	FDialogueRuntimeState State;

	/** Free-form map for game-side data that should travel with dialogue saves. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Dialogue Save")
	TMap<FName, float> ExtraVariables;

	UFUNCTION(BlueprintCallable, Category = "Dialogue Save")
	static UDialogueSaveGame* Create(const FDialogueRuntimeState& InState);

	/** Convenience: write to the default slot. Returns false on failure. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue Save")
	static bool SaveToSlot(const FDialogueRuntimeState& InState, const FString& SlotName, int32 UserIndex = 0);

	/** Convenience: read from a slot. Returns nullptr when the slot is empty. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue Save")
	static UDialogueSaveGame* LoadFromSlot(const FString& SlotName, int32 UserIndex = 0);
};
