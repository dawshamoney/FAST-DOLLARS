// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — The player-facing runtime component.

#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "Engine/Texture2D.h"
#include "DialogueTypes.h"
#include "DialogueRuntimeState.h"
#include "DialogueRunner.generated.h"

/** Fired when a new node becomes current. */
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnDialogueNodeEntered, UDialogueAsset*, Asset, FName, NodeId);

/** Fired when the current node's text should be displayed. */
DECLARE_DYNAMIC_MULTICAST_DELEGATE_FourParams(FOnDialogueLineShown, FText, Speaker, FText, Text, UTexture2D*, Portrait, bool, bIsRTL);

/**
 * Fired when a Choice node needs UI; the payload is already filtered by conditions.
 *
 * Deliberately NOT a dynamic delegate: UHT cannot expose a TArray of a USTRUCT as a
 * BlueprintAssignable event, and BindWidgetOptional-style UI code does not need the
 * Blueprint "Bind Event" node for this. It is a normal C++ multicast delegate, so
 * bind with AddUObject / AddLambda and remember to Remove on teardown.
 */
DECLARE_MULTICAST_DELEGATE_OneParam(FOnDialogueChoicesShown, const TArray<FDialogueChoice>&);

/** Fired for gameplay events authored in the asset. */
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnDialogueEvent, FName, EventName);

/** Fired when the conversation ends. */
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnDialogueFinished, FName, LastNodeId);

/**
 * Drop one of these on the PlayerController (or any persistent actor).
 *
 * Typical usage:
 *   Runner->StartDialogue(MyAsset);
 *   // UI listens to OnLineShown / OnChoicesShown
 *   Runner->Advance();                 // on click
 *   Runner->SelectChoice(ChoiceIndex); // on choice click
 *
 * Everything is Blueprint-callable. No ticking, no world scanning.
 */
UCLASS(ClassGroup = (Dialogue), meta = (BlueprintSpawnableComponent), DisplayName = "Dialogue Runner")
class DIALOGUESUITE_API UDialogueRunner : public UActorComponent
{
	GENERATED_BODY()

public:
	UDialogueRunner();

	// ---------------------------------------------------------------- API

	/** Starts a conversation. Returns false when the asset is invalid. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue")
	bool StartDialogue(UDialogueAsset* Asset);

	/** Starts at a specific node instead of StartNodeId (for "continue" flows). */
	UFUNCTION(BlueprintCallable, Category = "Dialogue")
	bool StartDialogueAtNode(UDialogueAsset* Asset, FName NodeId);

	/** Advances a Line node to its NextNodeId. No-op while awaiting a choice. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue")
	bool Advance();

	/** Picks a choice by its index in the *available* list. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue")
	bool SelectChoice(int32 AvailableIndex);

	/** Picks a choice by stable ChoiceId. Prefer this from game code. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue")
	bool SelectChoiceById(FName ChoiceId);

	/** Ends the conversation immediately. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue")
	void StopDialogue();

	// ---------------------------------------------------------------- State access (all BlueprintPure)

	UFUNCTION(BlueprintPure, Category = "Dialogue")
	UDialogueAsset* GetAsset() const { return State.Asset.Get(); }

	UFUNCTION(BlueprintPure, Category = "Dialogue")
	bool IsRunning() const { return State.Status != EDialogueStatus::Idle; }

	UFUNCTION(BlueprintPure, Category = "Dialogue")
	EDialogueStatus GetStatus() const { return State.Status; }

	UFUNCTION(BlueprintPure, Category = "Dialogue")
	FName GetCurrentNodeId() const { return State.CurrentNodeId; }

	/** Choices that pass their conditions right now. Valid during AwaitingChoice. */
	UFUNCTION(BlueprintPure, Category = "Dialogue")
	TArray<FDialogueChoice> GetAvailableChoices() const;

	/** All choices on the current node, including locked ones. Useful for greyed-out rows. */
	UFUNCTION(BlueprintPure, Category = "Dialogue")
	TArray<FDialogueChoice> GetAllChoices() const;

	// ---------------------------------------------------------------- Context

	UFUNCTION(BlueprintCallable, Category = "Dialogue|Context")
	void SetVariable(FName Key, float Value);

	UFUNCTION(BlueprintCallable, Category = "Dialogue|Context")
	float GetVariable(FName Key) const { return State.GetVariable(Key); }

	UFUNCTION(BlueprintCallable, Category = "Dialogue|Context")
	void SetFlag(FName Key, bool bValue);

	UFUNCTION(BlueprintPure, Category = "Dialogue|Context")
	bool HasFlag(FName Key) const { return State.HasFlag(Key); }

	/** By value: UHT cannot marshal a const reference to a USTRUCT across Blueprint. */
	UFUNCTION(BlueprintPure, Category = "Dialogue|Context")
	FDialogueRuntimeState GetRuntimeState() const { return State; }

	/** Restores a saved state and re-enters its node without firing start events twice. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue|Context")
	bool RestoreState(const FDialogueRuntimeState& InState);

	/** Clears all context (variables, flags, visited nodes) without starting a dialogue. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue|Context")
	void ResetContext() { State.Reset(); }

	// ---------------------------------------------------------------- Events

	UPROPERTY(BlueprintAssignable, Category = "Dialogue|Events")
	FOnDialogueNodeEntered OnNodeEntered;

	UPROPERTY(BlueprintAssignable, Category = "Dialogue|Events")
	FOnDialogueLineShown OnLineShown;

	/** C++ only — bind with AddUObject/AddLambda and clear in your destructor. */
	FOnDialogueChoicesShown OnChoicesShown;

	UPROPERTY(BlueprintAssignable, Category = "Dialogue|Events")
	FOnDialogueEvent OnDialogueEvent;

	UPROPERTY(BlueprintAssignable, Category = "Dialogue|Events")
	FOnDialogueFinished OnDialogueFinished;

	// ---------------------------------------------------------------- Config

	/** When true, EnterConditions are checked with bFailIfMissing treated as authoritative. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue|Config")
	bool bStrictConditions = true;

protected:
	/** Moves to a node, evaluates gates, and broadcasts the right delegate. */
	bool EnterNode(FName NodeId);

	/** Broadcasts line/choice events for the current node. */
	void PresentCurrentNode();

	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Dialogue|State")
	FDialogueRuntimeState State;

private:
	/** Resolved portrait pointer kept alive for the duration of the line. */
	UPROPERTY(Transient)
	TObjectPtr<UTexture2D> CachedPortrait;
};
