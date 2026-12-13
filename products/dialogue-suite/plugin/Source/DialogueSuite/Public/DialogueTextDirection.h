// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — RTL / bidi support. The differentiator module.

#pragma once

#include "CoreMinimal.h"
#include "DialogueTypes.h"

namespace DialogueSuite
{
	/** True when the given culture code is a right-to-left language. */
	DIALOGUESUITE_API bool IsRTLCulture(const FString& Culture);

	/** True when the active engine culture is RTL. */
	DIALOGUESUITE_API bool IsCurrentCultureRTL();

	/** A node renders RTL when forced, or when the resolved text is RTL-dominant. */
	DIALOGUESUITE_API bool ShouldRenderRTL(const FDialogueNode& Node);

	/**
	 * Detects direction dominance in a string (Arabic/Hebrew/Persian/Urdu letters).
	 * Mixed strings are resolved by counting RTL vs LTR letters.
	 */
	DIALOGUESUITE_API bool IsTextRTLExtent(const FString& Text);

	/**
	 * Reorders a logical string into visual order for engines/widgets that do not
	 * implement the Unicode Bidi Algorithm. Handles the common killer cases:
	 * Arabic text mixed with Latin words, numbers, and punctuation.
	 *
	 * Mirrors bracket pairs and trailing punctuation per the UBA rules that
	 * matter in game dialogue. Not a replacement for HarfBuzz shaping.
	 */
	DIALOGUESUITE_API FString ToVisualOrder(const FString& Logical, bool bIsRTL);

	/**
	 * Applies directional isolates (U+2066..U+2069) around LTR runs inside RTL text
	 * so that a compliant text renderer resolves them correctly.
	 */
	DIALOGUESUITE_API FString ApplyDirectionalIsolates(const FString& Logical);
}
