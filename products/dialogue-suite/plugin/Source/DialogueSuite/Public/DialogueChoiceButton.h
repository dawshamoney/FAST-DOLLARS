// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — a choice button that knows its own index.

#pragma once

#include "CoreMinimal.h"
#include "Components/Button.h"
#include "DialogueChoiceButton.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnDialogueChoiceClicked, int32, ChoiceIndex);

/**
 * UButton with an index payload.
 *
 * Why this exists: UButton::OnClicked passes no arguments, so a generated choice
 * list cannot tell which row was pressed without an index->widget map that leaks
 * when widgets are rebuilt. Carrying the index on the button removes that whole
 * class of bug.
 */
UCLASS(DisplayName = "Dialogue Choice Button")
class DIALOGUESUITE_API UDialogueChoiceButton : public UButton
{
	GENERATED_BODY()

public:
	/** Index into the *available* choice array at the moment of the click. */
	UPROPERTY(BlueprintReadWrite, Category = "Dialogue")
	int32 ChoiceIndex = INDEX_NONE;

	UPROPERTY(BlueprintAssignable, Category = "Dialogue")
	FOnDialogueChoiceClicked OnChoiceClicked;

	UFUNCTION()
	void HandleClicked();

	virtual void SynchronizeProperties() override;
};
