// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — the working demo, built in C++ so it needs no .uasset.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "GameFramework/GameModeBase.h"
#include "DialogueDemoNPC.generated.h"

class UDialogueRunner;
class UDialogueAsset;
class UBoxComponent;
class UStaticMeshComponent;
class UWidgetComponent;
class UDialogueWidgetBase;

/**
 * A complete, playable dialogue demo that ships as pure C++.
 *
 * Why this exists
 * ---------------
 * A plugin that ships only source can be verified but not *seen*. Normally that means
 * shipping a .uasset demo map, which requires the editor to author. This actor instead
 * builds the whole demo at runtime:
 *
 *   - its own UDialogueAsset, generated in code on BeginPlay
 *   - a trigger volume, a placeholder mesh, and a floating prompt
 *   - the runnable UI (UDialogueWidgetBase) created on the local player's viewport
 *   - a Dialogue Runner on the player controller, created on demand
 *
 * Place one instance in any level, press Play, walk into it, and the full feature set
 * is visible with zero content dependencies. Drop it into an empty level and the plugin
 * demonstrates itself.
 *
 * The generated dialogue deliberately exercises every feature a buyer needs to see:
 * branching, a numeric condition, a flag condition, a locked choice with a hint, an
 * event node, and a second conversation in Arabic to show the RTL path.
 */
UCLASS(ClassGroup = (Dialogue), meta = (DisplayName = "Dialogue Demo NPC"))
class DIALOGUESUITE_API ADialogueDemoNPC : public AActor
{
	GENERATED_BODY()

public:
	ADialogueDemoNPC();

	/** Which conversation this actor runs. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue Demo")
	bool bUseArabicDemo = false;

	/** Text drawn above the actor so the player knows where to walk. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue Demo")
	FString PromptText = TEXT("Walk here  -  E to talk");

	/** Reveal the player's reputation and the seal flag at the start of the demo. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue Demo")
	bool bSeedDemoContext = true;

	/** Starts the conversation. Bound to the trigger and to the interact key. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue Demo")
	void StartConversation(APawn* InteractingPawn);

	/** The dialogue asset this actor generated. Valid after BeginPlay. */
	UFUNCTION(BlueprintPure, Category = "Dialogue Demo")
	UDialogueAsset* GetDialogueAsset() const { return DialogueAsset; }

	/** Which node the generated asset starts at. */
	UFUNCTION(BlueprintPure, Category = "Dialogue Demo")
	FName GetStartNodeId() const;

protected:
	virtual void BeginPlay() override;
	virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;

	UFUNCTION()
	void HandleTriggerBegin(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
		UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep,
		const FHitResult& SweepResult);

	UFUNCTION()
	void HandleDialogueEvent(FName EventName);

	UFUNCTION()
	void HandleDialogueFinished(FName LastNodeId);

private:
	/** Builds the English demo conversation. */
	static void BuildEnglishDemo(UDialogueAsset& Asset);

	/** Builds the Arabic demo conversation (same shape, RTL content). */
	static void BuildArabicDemo(UDialogueAsset& Asset);

	/** Finds or creates the runner on the local player controller. */
	UDialogueRunner* ResolveRunner();

	/** Creates the dialogue widget if it is not up yet. */
	UDialogueWidgetBase* ResolveWidget();

	/** Pushes the demo's game state into the runner (reputation, flags). */
	void SeedContext(UDialogueRunner* Runner);

	UPROPERTY(VisibleAnywhere, Category = "Dialogue Demo")
	TObjectPtr<UBoxComponent> Trigger;

	UPROPERTY(VisibleAnywhere, Category = "Dialogue Demo")
	TObjectPtr<UStaticMeshComponent> Body;

	UPROPERTY(VisibleAnywhere, Category = "Dialogue Demo")
	TObjectPtr<UWidgetComponent> PromptWidget;

	UPROPERTY(Transient)
	TObjectPtr<UDialogueAsset> DialogueAsset;

	UPROPERTY(Transient)
	TObjectPtr<UDialogueRunner> CachedRunner;

	UPROPERTY(Transient)
	TObjectPtr<UDialogueWidgetBase> CachedWidget;

	/** True once the player has walked into the trigger. */
	bool bPlayerInRange = false;
};

/**
 * A game mode that spawns one English and one Arabic demo NPC in front of the player
 * start. Set this as the GameMode override of any empty level and the plugin
 * demonstrates itself with no content assets at all.
 */
UCLASS(ClassGroup = (Dialogue), DisplayName = "Dialogue Demo Game Mode")
class DIALOGUESUITE_API ADialogueDemoGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	ADialogueDemoGameMode();

	/** Spawn the demo actors once the world is ready. */
	virtual void StartPlay() override;

	/** Distance in front of the player start where the actors are placed. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue Demo")
	float SpawnDistance = 500.f;

	/** Also spawn the Arabic NPC to the right of the English one. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue Demo")
	bool bSpawnArabicDemo = true;
};
