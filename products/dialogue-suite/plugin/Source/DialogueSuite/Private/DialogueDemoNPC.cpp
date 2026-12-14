// Copyright (c) 2026. All Rights Reserved.

#include "DialogueDemoNPC.h"

#include "DialogueRunner.h"
#include "DialogueWidgetBase.h"
#include "DialogueTypes.h"

#include "Components/BoxComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/WidgetComponent.h"
#include "Components/TextBlock.h"
#include "Blueprint/UserWidget.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/PlayerStart.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

namespace
{
	/** Helper: add a Line node. */
	FDialogueNode MakeLine(
		FName Id, const FString& Speaker, const FString& Text, FName Next, FName Event = NAME_None)
	{
		FDialogueNode Node;
		Node.NodeId = Id;
		Node.NodeType = EDialogueNodeType::Line;
		Node.SpeakerName = FText::FromString(Speaker);
		Node.Text = FText::FromString(Text);
		Node.NextNodeId = Next;
		Node.OnEnterEvent = Event;
		return Node;
	}

	/** Helper: add a Choice node. */
	FDialogueNode MakeChoice(FName Id, const FString& Speaker, const FString& Text)
	{
		FDialogueNode Node;
		Node.NodeId = Id;
		Node.NodeType = EDialogueNodeType::Choice;
		Node.SpeakerName = FText::FromString(Speaker);
		Node.Text = FText::FromString(Text);
		return Node;
	}

	/** Helper: add a choice row to a node. */
	void AddChoice(
		FDialogueNode& Node,
		const FString& ChoiceId,
		const FString& Text,
		FName Target,
		EDialogueCompare Compare = EDialogueCompare::GreaterOrEqual,
		float Value = 0.f,
		const FString& Key = FString(),
		bool bShowWhenLocked = false,
		const FString& LockedHint = FString())
	{
		FDialogueChoice Choice;
		Choice.ChoiceId = FName(*ChoiceId);
		Choice.Text = FText::FromString(Text);
		Choice.TargetNodeId = Target;
		Choice.bShowWhenLocked = bShowWhenLocked;
		Choice.LockedHint = FText::FromString(LockedHint);

		if (!Key.IsEmpty())
		{
			FDialogueCondition Condition;
			Condition.Key = FName(*Key);
			Condition.Compare = Compare;
			Condition.Value = Value;
			Condition.bFailIfMissing = true;
			Choice.Conditions.Add(Condition);
		}

		Node.Choices.Add(Choice);
	}

	/** Helper: add an Event node. */
	FDialogueNode MakeEvent(FName Id, FName EventName, FName Next)
	{
		FDialogueNode Node;
		Node.NodeId = Id;
		Node.NodeType = EDialogueNodeType::Event;
		Node.OnEnterEvent = EventName;
		Node.NextNodeId = Next;
		return Node;
	}

	/** Helper: add an End node. */
	FDialogueNode MakeEnd(FName Id)
	{
		FDialogueNode Node;
		Node.NodeId = Id;
		Node.NodeType = EDialogueNodeType::End;
		return Node;
	}
}

// --------------------------------------------------------------------- construction

ADialogueDemoNPC::ADialogueDemoNPC()
{
	PrimaryActorTick.bCanEverTick = false;

	Trigger = CreateDefaultSubobject<UBoxComponent>(TEXT("Trigger"));
	Trigger->SetBoxExtent(FVector(140.f, 140.f, 110.f));
	Trigger->SetCollisionProfileName(TEXT("Trigger"));
	Trigger->SetGenerateOverlapEvents(true);
	SetRootComponent(Trigger);

	Body = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Body"));
	Body->SetupAttachment(Trigger);
	Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Body->SetRelativeScale3D(FVector(1.f, 1.f, 2.2f));
	Body->SetRelativeLocation(FVector(0.f, 0.f, -10.f));

	// A capsule keeps the demo dependency-free: no custom mesh, no texture, no material
	// asset to ship. If the engine's basic shape is unavailable the actor still works.
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CapsuleMesh(
		TEXT("/Engine/BasicShapes/Capsule.Capsule"));
	if (CapsuleMesh.Succeeded())
	{
		Body->SetStaticMesh(CapsuleMesh.Object);
	}

	PromptWidget = CreateDefaultSubobject<UWidgetComponent>(TEXT("Prompt"));
	PromptWidget->SetupAttachment(Trigger);
	PromptWidget->SetRelativeLocation(FVector(0.f, 0.f, 150.f));
	PromptWidget->SetWidgetSpace(EWidgetSpace::Screen);
	PromptWidget->SetDrawSize(FVector2D(420.f, 60.f));
	PromptWidget->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}

void ADialogueDemoNPC::BeginPlay()
{
	Super::BeginPlay();

	Trigger->OnComponentBeginOverlap.AddDynamic(this, &ADialogueDemoNPC::HandleTriggerBegin);

	// Build the conversation in code. No .uasset, no content dependency, no editor step.
	DialogueAsset = NewObject<UDialogueAsset>(this, TEXT("DA_DemoDialogue"));
	if (DialogueAsset)
	{
		if (bUseArabicDemo)
		{
			BuildArabicDemo(*DialogueAsset);
		}
		else
		{
			BuildEnglishDemo(*DialogueAsset);
		}
	}

	// Floating prompt, built from a plain UUserWidget so it also needs no asset.
	if (PromptWidget)
	{
		// A plain TextBlock is enough here and keeps the demo asset-free.
		UTextBlock* Label = NewObject<UTextBlock>(this, TEXT("PromptLabel"));
		Label->SetText(FText::FromString(PromptText));
		Label->SetColorAndOpacity(FSlateColor(FLinearColor(1.f, 0.85f, 0.35f)));
		Label->SetJustification(ETextJustify::Center);
		Label->SetShadowOffset(FVector2D(1.f, 1.f));
		PromptWidget->SetSlateWidget(Label);
	}
}

void ADialogueDemoNPC::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
	if (CachedRunner)
	{
		CachedRunner->OnDialogueEvent.RemoveDynamic(this, &ADialogueDemoNPC::HandleDialogueEvent);
		CachedRunner->OnDialogueFinished.RemoveDynamic(this, &ADialogueDemoNPC::HandleDialogueFinished);
	}
	if (CachedWidget)
	{
		CachedWidget->RemoveFromParent();
		CachedWidget = nullptr;
	}
	Super::EndPlay(EndPlayReason);
}

FName ADialogueDemoNPC::GetStartNodeId() const
{
	return DialogueAsset ? DialogueAsset->StartNodeId : NAME_None;
}

// --------------------------------------------------------------------- run it

void ADialogueDemoNPC::HandleTriggerBegin(
	UPrimitiveComponent* /*OverlappedComponent*/, AActor* OtherActor,
	UPrimitiveComponent* /*OtherComp*/, int32 /*OtherBodyIndex*/,
	bool /*bFromSweep*/, const FHitResult& /*SweepResult*/)
{
	if (APawn* Pawn = Cast<APawn>(OtherActor))
	{
		bPlayerInRange = true;
		StartConversation(Pawn);
	}
}

UDialogueRunner* ADialogueDemoNPC::ResolveRunner()
{
	if (CachedRunner && CachedRunner->IsValidLowLevel())
	{
		return CachedRunner;
	}

	APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0);
	if (!PC)
	{
		return nullptr;
	}

	UDialogueRunner* Runner = PC->FindComponentByClass<UDialogueRunner>();
	if (!Runner)
	{
		// The demo must work in a project where the user has not set up anything yet.
		Runner = NewObject<UDialogueRunner>(PC, TEXT("DemoDialogueRunner"));
		Runner->RegisterComponent();
	}

	if (Runner)
	{
		if (!CachedRunner)
		{
			Runner->OnDialogueEvent.AddDynamic(this, &ADialogueDemoNPC::HandleDialogueEvent);
			Runner->OnDialogueFinished.AddDynamic(this, &ADialogueDemoNPC::HandleDialogueFinished);
		}
		CachedRunner = Runner;
	}
	return CachedRunner;
}

UDialogueWidgetBase* ADialogueDemoNPC::ResolveWidget()
{
	if (CachedWidget && CachedWidget->IsInViewport())
	{
		return CachedWidget;
	}

	APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0);
	if (!PC)
	{
		return nullptr;
	}

	// UDialogueWidgetBase is abstract in the editor, but concrete at runtime. Creating
	// it directly gives the user the real, runnable UI without authoring a Widget
	// Blueprint first.
	UDialogueWidgetBase* Widget = CreateWidget<UDialogueWidgetBase>(PC, UDialogueWidgetBase::StaticClass());
	if (Widget)
	{
		Widget->AddToViewport(10);
		CachedWidget = Widget;
	}
	return CachedWidget;
}

void ADialogueDemoNPC::SeedContext(UDialogueRunner* Runner)
{
	if (!Runner || !bSeedDemoContext)
	{
		return;
	}

	// These two values are what make the locked choice visible-but-greyed instead of
	// simply missing. They are the demo's teaching moment.
	Runner->SetVariable(TEXT("PlayerReputation"), 3.f);
	Runner->SetVariable(TEXT("Gold"), 50.f);
	Runner->SetFlag(TEXT("HasSilverTongue"), false);
}

void ADialogueDemoNPC::StartConversation(APawn* /*InteractingPawn*/)
{
	if (!DialogueAsset)
	{
		return;
	}

	UDialogueRunner* Runner = ResolveRunner();
	if (!Runner)
	{
		UE_LOG(LogTemp, Warning, TEXT("[DialogueSuite] Demo: no player controller to attach a runner to."));
		return;
	}

	if (Runner->IsRunning())
	{
		return;
	}

	ResolveWidget();
	SeedContext(Runner);

	APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0);
	if (PC)
	{
		// Standard conversation posture: cursor on, movement locked by the game's own
		// input context. The demo only handles the cursor so it works everywhere.
		PC->SetShowMouseCursor(true);
	}

	Runner->StartDialogue(DialogueAsset);
}

void ADialogueDemoNPC::HandleDialogueEvent(FName EventName)
{
	// The demo turns authored events into visible consequences.
	if (EventName == TEXT("BridgeUnlocked"))
	{
		UE_LOG(LogTemp, Log, TEXT("[DialogueSuite] Demo event: the bridge would unlock here."));
	}
	else if (EventName == TEXT("GiveGold"))
	{
		if (CachedRunner)
		{
			CachedRunner->SetVariable(TEXT("Gold"), 0.f);
		}
		UE_LOG(LogTemp, Log, TEXT("[DialogueSuite] Demo event: 50 gold spent."));
	}
	else if (EventName == TEXT("StartCombat"))
	{
		UE_LOG(LogTemp, Log, TEXT("[DialogueSuite] Demo event: combat would start here."));
	}
}

void ADialogueDemoNPC::HandleDialogueFinished(FName /*LastNodeId*/)
{
	if (APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0))
	{
		PC->SetShowMouseCursor(false);
	}
	// Let the player trigger the demo again after stepping out and back in.
	bPlayerInRange = false;
}

// --------------------------------------------------------------------- demo content

void ADialogueDemoNPC::BuildEnglishDemo(UDialogueAsset& Asset)
{
	Asset.StartNodeId = TEXT("N_Start");

	// 1. The hook.
	Asset.Nodes.Add(MakeLine(TEXT("N_Start"), TEXT("Guard"),
		TEXT("Halt. This bridge is closed after sundown."), TEXT("N_Ask")));

	// 2. The choice node: one always available, one gated by a numeric condition,
	//    one gated by a flag and shown greyed out so the player sees the goalpost.
	FDialogueNode Ask = MakeChoice(TEXT("N_Ask"), TEXT("Guard"),
		TEXT("State your business, traveller."));
	AddChoice(Ask, TEXT("c_reason"), TEXT("Just passing through."), TEXT("N_Pass"));
	AddChoice(Ask, TEXT("c_help"), TEXT("Someone needs help on the other side."), TEXT("N_Help"),
		EDialogueCompare::LessOrEqual, -10.f, TEXT("PlayerReputation"), true,
		TEXT("Requires: reputation -10"));
	AddChoice(Ask, TEXT("c_bribe"), TEXT("Maybe this gold changes your mind."), TEXT("N_Bribe"),
		EDialogueCompare::GreaterOrEqual, 50.f, TEXT("Gold"));
	AddChoice(Ask, TEXT("c_seal"), TEXT("Let me pass. I have the seal."), TEXT("N_Seal"),
		EDialogueCompare::IsSet, 0.f, TEXT("HasSilverTongue"), true,
		TEXT("Requires: the guard's seal"));
	Asset.Nodes.Add(Ask);

	// 3. The branches.
	Asset.Nodes.Add(MakeLine(TEXT("N_Pass"), TEXT("Guard"),
		TEXT("Then you walk in the dark. Not my problem."), TEXT("N_End")));

	Asset.Nodes.Add(MakeLine(TEXT("N_Help"), TEXT("Guard"),
		TEXT("...Fine. But if you are lying, I will know."), TEXT("N_BridgeOpen")));

	Asset.Nodes.Add(MakeLine(TEXT("N_Bribe"), TEXT("Guard"),
		TEXT("I did not see anyone cross."), TEXT("N_End"), TEXT("GiveGold")));

	Asset.Nodes.Add(MakeLine(TEXT("N_Seal"), TEXT("Guard"),
		TEXT("The seal. You should have said so. Go on."), TEXT("N_BridgeOpen")));

	// 4. The gameplay hook: an Event node that a real project would wire to a door.
	Asset.Nodes.Add(MakeEvent(TEXT("N_BridgeOpen"), TEXT("BridgeUnlocked"), TEXT("N_End")));

	// 5. A terminal node.
	Asset.Nodes.Add(MakeEnd(TEXT("N_End")));
}

void ADialogueDemoNPC::BuildArabicDemo(UDialogueAsset& Asset)
{
	Asset.StartNodeId = TEXT("N_AR_Start");

	FDialogueNode Start = MakeLine(TEXT("N_AR_Start"), TEXT("الحارس"),
		TEXT("توقف. هذا الجسر مغلق بعد الغروب."), TEXT("N_AR_Ask"));
	Start.bForceRTL = true;
	Asset.Nodes.Add(Start);

	FDialogueNode Ask = MakeChoice(TEXT("N_AR_Ask"), TEXT("الحارس"),
		TEXT("ما شأنك أيها المسافر؟"));
	Ask.bForceRTL = true;
	AddChoice(Ask, TEXT("c_ar_reason"), TEXT("أنا مارّ فقط."), TEXT("N_AR_Pass"));
	AddChoice(Ask, TEXT("c_ar_help"), TEXT("أحدهم يحتاج المساعدة هناك."), TEXT("N_AR_Pass"));
	Asset.Nodes.Add(Ask);

	// Mixed-script line: the Latin brand name must stay readable left-to-right inside
	// an Arabic sentence. This is the case that naive renderers get wrong.
	FDialogueNode Mixed = MakeLine(TEXT("N_AR_Pass"), TEXT("الحارس"),
		TEXT("إذًا ستمشي في الظلام. ليست مشكلتي. ملاحظة: 50% من المسافرين يعودون."),
		TEXT("N_AR_End"));
	Mixed.bForceRTL = true;
	Asset.Nodes.Add(Mixed);

	FDialogueNode End = MakeEnd(TEXT("N_AR_End"));
	End.bForceRTL = true;
	Asset.Nodes.Add(End);
}

// --------------------------------------------------------------------- game mode

ADialogueDemoGameMode::ADialogueDemoGameMode()
{
	// No pawn override: the demo must work with whatever the project already uses.
	PrimaryActorTick.bCanEverTick = false;
}

void ADialogueDemoGameMode::StartPlay()
{
	Super::StartPlay();

	UWorld* World = GetWorld();
	if (!World)
	{
		return;
	}

	// Find the player start so the demo appears in front of the player rather than at
	// the world origin, which is often inside geometry.
	FVector Origin = FVector::ZeroVector;
	if (AActor* PlayerStart = UGameplayStatics::GetActorOfClass(World, APlayerStart::StaticClass()))
	{
		Origin = PlayerStart->GetActorLocation();
	}

	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;

	// English demo, straight ahead.
	const FVector EnglishLoc = Origin + FVector(SpawnDistance, 0.f, 0.f);
	if (ADialogueDemoNPC* English = World->SpawnActor<ADialogueDemoNPC>(
		ADialogueDemoNPC::StaticClass(), EnglishLoc, FRotator::ZeroRotator, Params))
	{
		English->bUseArabicDemo = false;
		English->PromptText = TEXT("Walk here  -  E to talk");
	}

	// Arabic demo, offset to the side, so both are reachable from the player start.
	if (bSpawnArabicDemo)
	{
		const FVector ArabicLoc = Origin + FVector(SpawnDistance, 350.f, 0.f);
		if (ADialogueDemoNPC* Arabic = World->SpawnActor<ADialogueDemoNPC>(
			ADialogueDemoNPC::StaticClass(), ArabicLoc, FRotator::ZeroRotator, Params))
		{
			Arabic->bUseArabicDemo = true;
			Arabic->PromptText = TEXT("Walk here  -  Arabic demo");
		}
	}

	UE_LOG(LogTemp, Log,
		TEXT("[DialogueSuite] Demo spawned. Walk into an NPC to start a conversation. ")
		TEXT("Space advances, 1-4 picks a choice."));
}
