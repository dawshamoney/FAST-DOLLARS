// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — Condition evaluation.

#pragma once

#include "CoreMinimal.h"
#include "DialogueTypes.h"
#include "DialogueRuntimeState.h"

namespace DialogueSuite
{
	/**
	 * Evaluates a single condition against a runtime state.
	 * Pure, allocation-free, thread-safe to call on the game thread.
	 */
	DIALOGUESUITE_API bool EvaluateCondition(const FDialogueCondition& Condition, const FDialogueRuntimeState& State);

	/**
	 * Evaluates all conditions (logical AND). An empty array always passes.
	 */
	DIALOGUESUITE_API bool EvaluateConditions(const TArray<FDialogueCondition>& Conditions, const FDialogueRuntimeState& State);

	/**
	 * True when every condition on the choice passes.
	 */
	DIALOGUESUITE_API bool IsChoiceAvailable(const FDialogueChoice& Choice, const FDialogueRuntimeState& State);
}
