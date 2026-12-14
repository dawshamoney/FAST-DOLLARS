// Copyright (c) 2026. All Rights Reserved.

#include "DialogueRunner.h"
#include "DialogueConditionEvaluator.h"
#include "DialogueTextDirection.h"

UDialogueRunner::UDialogueRunner()
{
	PrimaryComponentTick.bCanEverTick = false;
	bWantsInitializeComponent = false;
}

// --------------------------------------------------------------------- Start / flow

bool UDialogueRunner::StartDialogue(UDialogueAsset* Asset)
{
	if (!Asset)
	{
		UE_LOG(LogTemp, Warning, TEXT("[DialogueSuite] StartDialogue called with a null asset."));
		return false;
	}
	if (Asset->StartNodeId.IsNone())
	{
		UE_LOG(LogTemp, Warning,
			TEXT("[DialogueSuite] '%s' has no StartNodeId. Open the asset and set one, ")
			TEXT("or call StartDialogueAtNode()."), *Asset->GetName());
		return false;
	}
	return StartDialogueAtNode(Asset, Asset->StartNodeId);
}

bool UDialogueRunner::StartDialogueAtNode(UDialogueAsset* Asset, FName NodeId)
{
	if (!Asset || NodeId.IsNone())
	{
		return false;
	}
	if (!Asset->FindNode(NodeId))
	{
		UE_LOG(LogTemp, Warning, TEXT("[DialogueSuite] Node '%s' not found in '%s'."),
			*NodeId.ToString(), *Asset->GetName());
		return false;
	}
	if (State.Status != EDialogueStatus::Idle)
	{
		// Restarting mid-conversation is legal; close the old one first so listeners
		// are not left holding a half-open UI.
		StopDialogue();
	}

	State.Reset();
	State.Asset = Asset;
	return EnterNode(NodeId);
}

bool UDialogueRunner::EnterNode(FName NodeId)
{
	const UDialogueAsset* Asset = State.Asset.Get();
	if (!Asset)
	{
		return false;
	}

	const FDialogueNode* Node = Asset->FindNode(NodeId);
	if (!Node)
	{
		UE_LOG(LogTemp, Warning, TEXT("[DialogueSuite] Broken flow: node '%s' missing."), *NodeId.ToString());
		StopDialogue();
		return false;
	}

	// Enter gates
	if (!DialogueSuite::EvaluateConditions(Node->EnterConditions, State))
	{
		// Failing an enter gate is a graceful end, not an error.
		StopDialogue();
		return false;
	}

	State.CurrentNodeId = NodeId;
	State.Status = EDialogueStatus::ShowingLine;
	State.VisitedNodes.Add(NodeId);

	OnNodeEntered.Broadcast(Asset, NodeId);

	if (!Node->OnEnterEvent.IsNone())
	{
		OnDialogueEvent.Broadcast(Node->OnEnterEvent);
	}

	if (Node->NodeType == EDialogueNodeType::End)
	{
		StopDialogue();
		return true;
	}

	PresentCurrentNode();
	return true;
}

void UDialogueRunner::PresentCurrentNode()
{
	const UDialogueAsset* Asset = State.Asset.Get();
	if (!Asset)
	{
		return;
	}
	const FDialogueNode* Node = Asset->FindNode(State.CurrentNodeId);
	if (!Node)
	{
		StopDialogue();
		return;
	}

	// Resolve portrait (soft ptr) once per line.
	CachedPortrait = Node->SpeakerPortrait.IsNull() ? nullptr : Node->SpeakerPortrait.LoadSynchronous();

	const bool bIsRTL = DialogueSuite::ShouldRenderRTL(*Node);

	OnLineShown.Broadcast(Node->SpeakerName, Node->Text, CachedPortrait, bIsRTL);

	if (Node->NodeType == EDialogueNodeType::Choice)
	{
		TArray<FDialogueChoice> Available = GetAvailableChoices();
		State.Status = EDialogueStatus::AwaitingChoice;
		OnChoicesShown.Broadcast(Available);
	}
	else
	{
		State.Status = EDialogueStatus::ShowingLine;
	}
}

bool UDialogueRunner::Advance()
{
	if (State.Status != EDialogueStatus::ShowingLine)
	{
		return false;
	}

	const UDialogueAsset* Asset = State.Asset.Get();
	const FDialogueNode* Node = Asset ? Asset->FindNode(State.CurrentNodeId) : nullptr;
	if (!Node)
	{
		StopDialogue();
		return false;
	}

	if (Node->NextNodeId.IsNone())
	{
		StopDialogue();
		return true;
	}
	return EnterNode(Node->NextNodeId);
}

bool UDialogueRunner::SelectChoice(int32 AvailableIndex)
{
	if (State.Status != EDialogueStatus::AwaitingChoice)
	{
		return false;
	}
	const TArray<FDialogueChoice> Available = GetAvailableChoices();
	if (!Available.IsValidIndex(AvailableIndex))
	{
		return false;
	}
	return SelectChoiceById(Available[AvailableIndex].ChoiceId);
}

bool UDialogueRunner::SelectChoiceById(FName ChoiceId)
{
	if (State.Status != EDialogueStatus::AwaitingChoice)
	{
		return false;
	}

	const UDialogueAsset* Asset = State.Asset.Get();
	const FDialogueNode* Node = Asset ? Asset->FindNode(State.CurrentNodeId) : nullptr;
	if (!Node)
	{
		return false;
	}

	const FDialogueChoice* Chosen = nullptr;
	for (const FDialogueChoice& Choice : Node->Choices)
	{
		if (Choice.ChoiceId == ChoiceId)
		{
			Chosen = &Choice;
			break;
		}
	}

	// Re-check conditions: never let invalid/stale UI drive an illegal route.
	if (!Chosen || !DialogueSuite::IsChoiceAvailable(*Chosen, State))
	{
		return false;
	}

	State.PickedChoices.Add(Chosen->ChoiceId);

	if (!Chosen->OnPickedEvent.IsNone())
	{
		OnDialogueEvent.Broadcast(Chosen->OnPickedEvent);
	}

	if (Chosen->TargetNodeId.IsNone())
	{
		StopDialogue();
		return true;
	}
	return EnterNode(Chosen->TargetNodeId);
}

void UDialogueRunner::StopDialogue()
{
	if (State.Status == EDialogueStatus::Idle || State.Status == EDialogueStatus::Finished)
	{
		// Idempotent: Advance() on the last line and a subsequent StopDialogue() must
		// not fire OnDialogueFinished twice, or the UI tears down twice.
		return;
	}

	const FName Last = State.CurrentNodeId;
	State.Status = EDialogueStatus::Finished;
	CachedPortrait = nullptr;
	OnDialogueFinished.Broadcast(Last);
}

// --------------------------------------------------------------------- Queries

TArray<FDialogueChoice> UDialogueRunner::GetAvailableChoices() const
{
	TArray<FDialogueChoice> Out;
	if (const UDialogueAsset* Asset = State.Asset.Get())
	{
		if (const FDialogueNode* Node = Asset->FindNode(State.CurrentNodeId))
		{
			for (const FDialogueChoice& Choice : Node->Choices)
			{
				if (DialogueSuite::IsChoiceAvailable(Choice, State))
				{
					Out.Add(Choice);
				}
			}
		}
	}
	return Out;
}

TArray<FDialogueChoice> UDialogueRunner::GetAllChoices() const
{
	if (const UDialogueAsset* Asset = State.Asset.Get())
	{
		if (const FDialogueNode* Node = Asset->FindNode(State.CurrentNodeId))
		{
			return Node->Choices;
		}
	}
	return TArray<FDialogueChoice>();
}

// --------------------------------------------------------------------- Context

void UDialogueRunner::SetVariable(FName Key, float Value) { State.SetVariable(Key, Value); }

void UDialogueRunner::SetFlag(FName Key, bool bValue)
{
	State.SetFlag(Key, bValue);
	// Mirror into the numeric map so a flag can also be compared numerically,
	// e.g. "IsRogue>=1". Cheap, and it removes a class of "why is my gate false".
	State.SetVariable(Key, bValue ? 1.f : 0.f);
}

bool UDialogueRunner::RestoreState(const FDialogueRuntimeState& InState)
{
	if (!InState.Asset.IsValid())
	{
		return false;
	}
	State = InState;
	if (!State.CurrentNodeId.IsNone())
	{
		return EnterNode(State.CurrentNodeId);
	}
	return true;
}
