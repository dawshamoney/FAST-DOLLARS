// Copyright (c) 2026. All Rights Reserved.

#include "DialogueTypes.h"
#include "Misc/DataValidation.h"

const FDialogueNode* UDialogueAsset::FindNode(FName NodeId) const
{
	return Nodes.FindByPredicate([NodeId](const FDialogueNode& Node)
	{
		return Node.NodeId == NodeId;
	});
}

TArray<FString> UDialogueAsset::Validate() const
{
	TArray<FString> Problems;

	if (Nodes.Num() == 0)
	{
		Problems.Add(TEXT("Asset has no nodes."));
		return Problems;
	}

	if (StartNodeId.IsNone())
	{
		Problems.Add(TEXT("StartNodeId is empty."));
	}
	else if (!FindNode(StartNodeId))
	{
		Problems.Add(FString::Printf(TEXT("StartNodeId '%s' does not exist."), *StartNodeId.ToString()));
	}

	TSet<FName> Seen;
	for (const FDialogueNode& Node : Nodes)
	{
		if (Node.NodeId.IsNone())
		{
			Problems.Add(TEXT("A node has an empty NodeId."));
			continue;
		}
		if (Seen.Contains(Node.NodeId))
		{
			Problems.Add(FString::Printf(TEXT("Duplicate NodeId '%s'."), *Node.NodeId.ToString()));
		}
		Seen.Add(Node.NodeId);
	}

	for (const FDialogueNode& Node : Nodes)
	{
		const FString IdStr = Node.NodeId.ToString();

		if (Node.NodeType != EDialogueNodeType::End && !Node.NextNodeId.IsNone()
			&& !FindNode(Node.NextNodeId))
		{
			Problems.Add(FString::Printf(TEXT("Node '%s': NextNodeId '%s' does not exist."),
				*IdStr, *Node.NextNodeId.ToString()));
		}

		if (Node.NodeType == EDialogueNodeType::Line && Node.NextNodeId.IsNone())
		{
			Problems.Add(FString::Printf(
				TEXT("Node '%s': Line node has no NextNodeId (conversation will end here)."), *IdStr));
		}

		if (Node.NodeType == EDialogueNodeType::Choice && Node.Choices.Num() == 0)
		{
			Problems.Add(FString::Printf(TEXT("Node '%s': Choice node has no choices."), *IdStr));
		}

		TSet<FName> ChoiceIds;
		for (const FDialogueChoice& Choice : Node.Choices)
		{
			if (Choice.ChoiceId.IsNone())
			{
				Problems.Add(FString::Printf(TEXT("Node '%s': a choice has no ChoiceId."), *IdStr));
			}
			else if (ChoiceIds.Contains(Choice.ChoiceId))
			{
				Problems.Add(FString::Printf(TEXT("Node '%s': duplicate ChoiceId '%s'."),
					*IdStr, *Choice.ChoiceId.ToString()));
			}
			ChoiceIds.Add(Choice.ChoiceId);

			if (!Choice.TargetNodeId.IsNone() && !FindNode(Choice.TargetNodeId))
			{
				Problems.Add(FString::Printf(TEXT("Node '%s' -> choice '%s': target '%s' does not exist."),
					*IdStr, *Choice.ChoiceId.ToString(), *Choice.TargetNodeId.ToString()));
			}

			for (const FDialogueCondition& Cond : Choice.Conditions)
			{
				if (Cond.Key.IsNone())
				{
					Problems.Add(FString::Printf(TEXT("Node '%s' -> choice '%s': condition with empty key."),
						*IdStr, *Choice.ChoiceId.ToString()));
				}
			}
		}

		for (const FDialogueCondition& Cond : Node.EnterConditions)
		{
			if (Cond.Key.IsNone())
			{
				Problems.Add(FString::Printf(TEXT("Node '%s': enter condition with empty key."), *IdStr));
			}
		}
	}

	return Problems;
}

#if WITH_EDITOR
EDataValidationResult UDialogueAsset::IsDataValid(FDataValidationContext& Context) const
{
	const TArray<FString> Problems = Validate();
	for (const FString& Problem : Problems)
	{
		Context.AddError(FText::FromString(Problem));
	}
	return Problems.Num() == 0 ? EDataValidationResult::Valid : EDataValidationResult::Invalid;
}
#endif
