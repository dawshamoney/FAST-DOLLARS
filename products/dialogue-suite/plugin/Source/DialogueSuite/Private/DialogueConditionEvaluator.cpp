// Copyright (c) 2026. All Rights Reserved.

#include "DialogueConditionEvaluator.h"

namespace DialogueSuite
{
	bool EvaluateCondition(const FDialogueCondition& Condition, const FDialogueRuntimeState& State)
	{
		if (Condition.Key.IsNone())
		{
			// An empty key is an authoring mistake; treat it as "no gate" rather than
			// silently blocking content. Validate() reports it at build time.
			return true;
		}

		const bool bHasVariable = State.Variables.Contains(Condition.Key);
		const bool bHasFlag = State.Flags.Contains(Condition.Key);

		if (!bHasVariable && !bHasFlag && Condition.bFailIfMissing)
		{
			return false;
		}

		switch (Condition.Compare)
		{
		case EDialogueCompare::IsSet:
			return bHasFlag;

		case EDialogueCompare::IsNotSet:
			return !bHasFlag;

		default:
			break;
		}

		const float Actual = State.GetVariable(Condition.Key, 0.f);

		switch (Condition.Compare)
		{
		case EDialogueCompare::Equal:          return FMath::IsNearlyEqual(Actual, Condition.Value);
		case EDialogueCompare::NotEqual:       return !FMath::IsNearlyEqual(Actual, Condition.Value);
		case EDialogueCompare::Greater:        return Actual > Condition.Value;
		case EDialogueCompare::GreaterOrEqual: return Actual >= Condition.Value;
		case EDialogueCompare::Less:           return Actual < Condition.Value;
		case EDialogueCompare::LessOrEqual:    return Actual <= Condition.Value;
		default:                               return true;
		}
	}

	bool EvaluateConditions(const TArray<FDialogueCondition>& Conditions, const FDialogueRuntimeState& State)
	{
		for (const FDialogueCondition& Condition : Conditions)
		{
			if (!EvaluateCondition(Condition, State))
			{
				return false;
			}
		}
		return true;
	}

	bool IsChoiceAvailable(const FDialogueChoice& Choice, const FDialogueRuntimeState& State)
	{
		return EvaluateConditions(Choice.Conditions, State);
	}
}
