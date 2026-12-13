// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — Core data types (Public API).

#pragma once

#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "DialogueTypes.generated.h"

class UTexture2D;
class USoundBase;
class FDataValidationContext;

/** How a node affects flow after its content has been shown. */
UENUM(BlueprintType)
enum class EDialogueNodeType : uint8
{
	/** Shows text, then advances automatically via NextNodeId. */
	Line        UMETA(DisplayName = "Line"),

	/** Shows text plus N choices; the player picks one. */
	Choice      UMETA(DisplayName = "Choice"),

	/** Runs a gameplay event (EventName) then continues via NextNodeId. */
	Event       UMETA(DisplayName = "Event"),

	/** Terminal node. Ends the conversation (optionally fires an event). */
	End         UMETA(DisplayName = "End")
};

/** How a condition compares a variable against a value. */
UENUM(BlueprintType)
enum class EDialogueCompare : uint8
{
	Equal           UMETA(DisplayName = "=="),
	NotEqual        UMETA(DisplayName = "!="),
	Greater         UMETA(DisplayName = ">"),
	GreaterOrEqual  UMETA(DisplayName = ">="),
	Less            UMETA(DisplayName = "<"),
	LessOrEqual     UMETA(DisplayName = "<="),
	/** True when the named global flag is set. */
	IsSet           UMETA(DisplayName = "Is Set"),
	/** True when the named global flag is NOT set. */
	IsNotSet        UMETA(DisplayName = "Is Not Set")
};

/**
 * A single requirement that gates a choice or a node.
 * Evaluated against the runtime dialogue context (variables + global flags).
 */
USTRUCT(BlueprintType)
struct DIALOGUESUITE_API FDialogueCondition
{
	GENERATED_BODY()

	/** Variable or flag name, e.g. "PlayerReputation", "HasKey", "Chapter". */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Condition")
	FName Key;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Condition")
	EDialogueCompare Compare = EDialogueCompare::GreaterOrEqual;

	/** Numeric operand. Ignored for IsSet / IsNotSet. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Condition")
	float Value = 0.f;

	/** If true, a missing key evaluates to false instead of defaulting to 0. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Condition")
	bool bFailIfMissing = true;
};

/**
 * One selectable answer on a Choice node.
 */
USTRUCT(BlueprintType)
struct DIALOGUESUITE_API FDialogueChoice
{
	GENERATED_BODY()

	/** Stable identity used by save games and analytics. Never auto-generated at runtime. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Choice")
	FName ChoiceId;

	/** Localized text. Kept as FText so it flows through the localization pipeline. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Choice")
	FText Text;

	/** Node to jump to when picked. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Choice")
	FName TargetNodeId;

	/** All conditions must pass for the choice to be visible/selectable. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Choice")
	TArray<FDialogueCondition> Conditions;

	/** When a choice is gated, show it greyed out instead of hidden. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Choice")
	bool bShowWhenLocked = false;

	/** Optional hint shown for locked choices ("Requires: Silver Tongue"). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Choice")
	FText LockedHint;

	/** Optional gameplay event fired when this choice is picked. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Choice")
	FName OnPickedEvent;
};

/**
 * A single node in a dialogue.
 */
USTRUCT(BlueprintType)
struct DIALOGUESUITE_API FDialogueNode
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	FName NodeId;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	EDialogueNodeType NodeType = EDialogueNodeType::Line;

	/** Speaker display name (localized). Empty = narrator. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	FText SpeakerName;

	/** Portrait shown with the line. Optional. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	TSoftObjectPtr<UTexture2D> SpeakerPortrait;

	/** Body text (localized). Supports rich text tags if your widget parses them. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node", meta = (MultiLine = true))
	FText Text;

	/** Optional voice-over for this line. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	TSoftObjectPtr<USoundBase> VoiceOver;

	/** Seconds to hold automatically. 0 = wait for player input. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	float AutoAdvanceSeconds = 0.f;

	/** Default continuation. Ignored on Choice and End nodes. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	FName NextNodeId;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	TArray<FDialogueChoice> Choices;

	/** Gate for entering this node at all. Fails -> conversation ends gracefully. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	TArray<FDialogueCondition> EnterConditions;

	/** Gameplay event fired when this node is entered. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	FName OnEnterEvent;

	/**
	 * Writing direction hint used by the RTL module.
	 * Auto = derived from the resolved culture at runtime.
	 */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Node")
	bool bForceRTL = false;

	FDialogueNode() = default;
};

/**
 * Dialogue asset. Authored in the editor, played at runtime.
 * Immutable at runtime — all mutable state lives in FDialogueRuntimeState.
 */
UCLASS(BlueprintType)
class DIALOGUESUITE_API UDialogueAsset : public UPrimaryDataAsset
{
	GENERATED_BODY()

public:
	/** Unique id of the first node. Must exist in Nodes. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Dialogue")
	FName StartNodeId;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Dialogue")
	TArray<FDialogueNode> Nodes;

	/** Optional author note shown in the editor only. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Dialogue")
	FString AuthorNotes;

	/** Returns the node with the given id, or nullptr. */
	UFUNCTION(BlueprintCallable, BlueprintPure, Category = "Dialogue")
	const FDialogueNode* FindNode(FName NodeId) const;

	/** Editor + runtime validation. Returns human-readable problems. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue")
	TArray<FString> Validate() const;

#if WITH_EDITOR
	virtual EDataValidationResult IsDataValid(FDataValidationContext& Context) const override;
#endif
};
