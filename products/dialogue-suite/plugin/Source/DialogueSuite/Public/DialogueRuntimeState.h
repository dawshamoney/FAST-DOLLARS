// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — Runtime state (save-game friendly, engine-agnostic-ish).

#pragma once

#include "CoreMinimal.h"
#include "DialogueTypes.h"
#include "DialogueRuntimeState.generated.h"

/** Where the player currently is, in a conversation. */
UENUM(BlueprintType)
enum class EDialogueStatus : uint8
{
	Idle,
	ShowingLine,
	AwaitingChoice,
	Finished
};

/**
 * All mutable conversation state.
 *
 * Design notes:
 *  - The asset (UDialogueAsset) is constant. Everything that changes lives here.
 *  - This struct is a plain USTRUCT with no pointers, so it serializes cleanly
 *    into a save game with no custom code.
 */
USTRUCT(BlueprintType)
struct DIALOGUESUITE_API FDialogueRuntimeState
{
	GENERATED_BODY()

	/**
	 * Asset currently playing. Weak so a stale save cannot keep it alive.
	 * Non-const on purpose: UHT rejects TWeakObjectPtr<const T> as a property type,
	 * and every read path treats it as const anyway.
	 */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "State")
	TWeakObjectPtr<UDialogueAsset> Asset;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "State")
	EDialogueStatus Status = EDialogueStatus::Idle;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "State")
	FName CurrentNodeId;

	/** Nodes visited, in order. Useful for analytics, quests, and "skip seen" features. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "State")
	TArray<FName> VisitedNodes;

	/** Choice ids the player has picked at least once. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "State")
	TSet<FName> PickedChoices;

	/** Numeric context variables (reputation, gold, chapter...). */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "State")
	TMap<FName, float> Variables;

	/** Boolean flags (HasKey, MetNpc01...). */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "State")
	TSet<FName> Flags;

	void Reset()
	{
		Asset = nullptr;
		Status = EDialogueStatus::Idle;
		CurrentNodeId = NAME_None;
		VisitedNodes.Reset();
		PickedChoices.Reset();
		Variables.Reset();
		Flags.Reset();
	}

	float GetVariable(FName Key, float Default = 0.f) const
	{
		if (const float* Found = Variables.Find(Key))
		{
			return *Found;
		}
		return Default;
	}

	void SetVariable(FName Key, float Value) { Variables.Add(Key, Value); }

	bool HasFlag(FName Key) const { return Flags.Contains(Key); }
	void SetFlag(FName Key, bool bValue)
	{
		if (bValue) { Flags.Add(Key); } else { Flags.Remove(Key); }
	}
};
