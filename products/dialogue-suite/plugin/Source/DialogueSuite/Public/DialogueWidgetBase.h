// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — Ready-made UMG widget base class.

#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "InputCoreTypes.h"
#include "DialogueTypes.h"
#include "DialogueWidgetBase.generated.h"

class UDialogueRunner;
class UDialogueChoiceButton;
class UTextBlock;
class UImage;
class UVerticalBox;
class UButton;
class UBorder;

/**
 * Drop-in dialogue UI.
 *
 * Two ways to use it:
 *
 *  A) Fast path — create a Widget Blueprint deriving from this class, leave the
 *     BindWidget properties unbound and press Play. The widget builds its own
 *     UI at runtime (text, speaker, portraits, choice list). Zero setup.
 *
 *  B) Full path — put your own Text/Image/VerticalBox widgets in the Designer
 *     and name them exactly as the BindWidget properties below. The widget
 *     binds to yours and you keep total visual control.
 *
 * Either way, all the RTL handling, choice gating, and input is done for you.
 */
UCLASS(Abstract, Blueprintable, DisplayName = "Dialogue Widget Base")
class DIALOGUESUITE_API UDialogueWidgetBase : public UUserWidget
{
	GENERATED_BODY()

public:
	/** Wire the widget to a runner. Called automatically if AutoBind is on. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue|UI")
	void BindRunner(UDialogueRunner* InRunner);

	UFUNCTION(BlueprintCallable, Category = "Dialogue|UI")
	void UnbindRunner();

	/** Advances the current line. Bound to the click/confirm input automatically. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue|UI")
	void AdvanceLine();

	/** Picks an available choice by index. */
	UFUNCTION(BlueprintCallable, Category = "Dialogue|UI")
	void PickChoice(int32 AvailableIndex);

	/** True when the widget should be visible (conversation running). */
	UFUNCTION(BlueprintPure, Category = "Dialogue|UI")
	bool IsDialogueActive() const;

	// ---------------------------------------------------------- Optional overrides

	/** Called after a line is displayed. Use it for typewriter effects, voices, etc. */
	UFUNCTION(BlueprintImplementableEvent, Category = "Dialogue|UI")
	void OnLineDisplayed(const FText& Speaker, const FText& Line, bool bIsRTL);

	/** Called after the choice list is rebuilt. NumLocked counts gated rows shown greyed out. */
	UFUNCTION(BlueprintImplementableEvent, Category = "Dialogue|UI")
	void OnChoicesRebuilt(int32 NumAvailable, int32 NumLocked);

	/** Direction the current line was resolved to (exposed for custom layouts). */
	UFUNCTION(BlueprintPure, Category = "Dialogue|UI")
	bool IsCurrentLineRTL() const { return bCurrentLineRTL; }

	/** Called when the conversation ends. */
	UFUNCTION(BlueprintImplementableEvent, Category = "Dialogue|UI")
	void OnConversationEnded(FName LastNodeId);

	/**
	 * Called when a choice button is pressed. Override to hook analytics or
	 * custom audio. The default implementation forwards to the runner.
	 */
	UFUNCTION(BlueprintNativeEvent, Category = "Dialogue|UI")
	void OnChoiceClickedInternal(int32 ChoiceIndex);
	virtual void OnChoiceClickedInternal_Implementation(int32 ChoiceIndex);

protected:
	virtual void NativeConstruct() override;
	virtual void NativeDestruct() override;
	virtual FReply NativeOnKeyDown(const FGeometry& InGeometry, const FKeyEvent& InKeyEvent) override;

	// ---------------------------------------------------------- Bound widgets (all optional)

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> SpeakerText;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> LineText;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UImage> PortraitImage;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UVerticalBox> ChoiceContainer;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UBorder> RootPanel;

	// ---------------------------------------------------------- Config

	/** When true the widget finds a Dialogue Runner on the owning player controller. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue|UI")
	bool bAutoBindToPlayerController = true;

	/** Key used to advance a line. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue|UI")
	FKey AdvanceKey = EKeys::SpaceBar;

	/** Build a basic UI in code when no widgets were bound in the Designer. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue|UI")
	bool bBuildFallbackUI = true;

	/** Show locked choices greyed out instead of hiding them. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Dialogue|UI")
	bool bShowLockedChoices = true;

private:
	// AddDynamic requires UFUNCTION on every bound handler, otherwise the bind
	// silently fails at runtime and the widget never shows anything.
	UFUNCTION()
	void HandleLineShown(FText Speaker, FText Text, UTexture2D* Portrait, bool bIsRTL);

	void HandleChoicesShown(const TArray<FDialogueChoice>& Available);

	UFUNCTION()
	void HandleFinished(FName LastNodeId);

	void BuildFallbackUI();
	void RebuildChoiceList(const TArray<FDialogueChoice>& Available);

	UPROPERTY()
	TObjectPtr<UDialogueRunner> Runner;

	UPROPERTY()
	TArray<TObjectPtr<UDialogueChoiceButton>> ChoiceButtons;

	UPROPERTY()
	TArray<FDialogueChoice> CurrentAvailableChoices;

	bool bBuiltFallbackUI = false;

	/** Last resolved direction, so custom widgets can query it outside the event. */
	bool bCurrentLineRTL = false;
};
