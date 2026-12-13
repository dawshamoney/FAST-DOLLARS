// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — CSV import/export (the authoring bridge to spreadsheets).

#pragma once

#include "CoreMinimal.h"
#include "DialogueTypes.h"

/**
 * Round-trips dialogue assets through CSV so writers and translators can work
 * in Google Sheets / Excel, and so localization vendors have a stable format.
 *
 * CSV layout (one row per node, choices encoded on the same row):
 *
 *   NodeId,Type,Speaker,Text,Next,Choices,Event,ForceRTL,EnterConditions
 *   N_Start,Line,Guide,"Welcome, traveller.",N_02,,,0,
 *   N_02,Choice,Guide,"What do you need?",,"c1=Tell me>N_03?rep>=5|c2=Leave>N_End",,0,Chapter>=2
 *
 * Choice grammar:   ChoiceId=Text>Target?cond1;cond2
 *   - '|' separates choices (inside the Choices column only)
 *   - ';' separates conditions
 *   - a trailing '?' with nothing after it means "no conditions"
 *   - Text may contain '=', '>' and '?' — the id ends at the first '=', the target
 *     starts at the last '>' before the condition section, and a '?' only starts
 *     the conditions when the text after it parses as a condition list.
 */
namespace DialogueSuite
{
	struct DIALOGUESUITE_API FImportResult
	{
		bool bSuccess = false;
		int32 NodesImported = 0;
		TArray<FString> Errors;
		TArray<FString> Warnings;
	};

	/**
	 * True when Text parses as a ';'-separated condition list, e.g.
	 * "rep>=5" / "HasKey" / "set:HasKey;Gold<10". Used to distinguish a real
	 * condition section from a '?' that is part of the dialogue line.
	 */
	DIALOGUESUITE_API bool IsConditionList(const FString& Text);

	/** Serializes an asset to CSV text. */
	DIALOGUESUITE_API FString ExportToCSV(const UDialogueAsset* Asset);

	/** Parses CSV text into an existing asset, replacing its nodes. */
	DIALOGUESUITE_API FImportResult ImportFromCSV(UDialogueAsset* Asset, const FString& CSV);

	/** Writes an asset to a file. Returns false and logs on IO failure. */
	DIALOGUESUITE_API bool ExportToFile(const UDialogueAsset* Asset, const FString& AbsolutePath);

	/** Reads a file and imports it. */
	DIALOGUESUITE_API FImportResult ImportFromFile(UDialogueAsset* Asset, const FString& AbsolutePath);
}
