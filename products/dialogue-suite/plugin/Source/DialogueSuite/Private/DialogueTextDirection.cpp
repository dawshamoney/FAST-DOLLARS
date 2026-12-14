// Copyright (c) 2026. All Rights Reserved.

#include "DialogueTextDirection.h"
#include "Internationalization/Culture.h"
#include "Internationalization/Internationalization.h"

namespace DialogueSuite
{
	namespace
	{
		/** Arabic block, Arabic Supplement/Extended, Hebrew, Syriac, Thaana, NKo, Samaritan. */
		bool IsRTLCodePoint(UChar32 C)
		{
			return (C >= 0x0590 && C <= 0x05FF)   // Hebrew
				|| (C >= 0x0600 && C <= 0x06FF)   // Arabic
				|| (C >= 0x0700 && C <= 0x074F)   // Syriac
				|| (C >= 0x0750 && C <= 0x077F)   // Arabic Supplement
				|| (C >= 0x0780 && C <= 0x07BF)   // Thaana
				|| (C >= 0x07C0 && C <= 0x07FF)   // NKo
				|| (C >= 0x0800 && C <= 0x083F)   // Samaritan
				|| (C >= 0x08A0 && C <= 0x08FF)   // Arabic Extended-A
				|| (C >= 0xFB50 && C <= 0xFDFF)   // Arabic Presentation Forms-A
				|| (C >= 0xFE70 && C <= 0xFEFF)   // Arabic Presentation Forms-B
				|| (C >= 0x10800 && C <= 0x10FFF) // Cypriot..Old Italic-ish RTL blocks
				|| (C >= 0x1E800 && C <= 0x1EFFF); // Adlam etc.
		}

		bool IsLTRLetter(UChar32 C)
		{
			return (C >= 0x0041 && C <= 0x005A)
				|| (C >= 0x0061 && C <= 0x007A)
				|| (C >= 0x00C0 && C <= 0x024F)
				|| (C >= 0x0370 && C <= 0x052F)
				|| (C >= 0x0900 && C <= 0x0DFF)   // Indic
				|| (C >= 0x4E00 && C <= 0x9FFF);  // CJK
		}

		/** Digits, both ASCII and Arabic-Indic, are "weak" in bidi terms. */
		bool IsDigit(UChar32 C)
		{
			return (C >= 0x0030 && C <= 0x0039)
				|| (C >= 0x0660 && C <= 0x0669)   // Arabic-Indic
				|| (C >= 0x06F0 && C <= 0x06F9);  // Extended Arabic-Indic
		}

		/** Punctuation that mirrors under RTL. */
		UChar32 MirrorPunctuation(UChar32 C)
		{
			switch (C)
			{
			case '(': return ')';
			case ')': return '(';
			case '[': return ']';
			case ']': return '[';
			case '{': return '}';
			case '}': return '{';
			case '<': return '>';
			case '>': return '<';
			default:  return C;
			}
		}
	}

	bool IsRTLCulture(const FString& Culture)
	{
		// Language subtags that are written right-to-left.
		static const TCHAR* RTLCultures[] = {
			TEXT("ar"), TEXT("he"), TEXT("fa"), TEXT("ur"), TEXT("ps"),
			TEXT("sd"), TEXT("yi"), TEXT("ug"), TEXT("ku"), TEXT("ckb")
		};

		const FString Lower = Culture.ToLower();
		for (const TCHAR* Tag : RTLCultures)
		{
			if (Lower == Tag || Lower.StartsWith(FString(Tag) + TEXT("-")))
			{
				return true;
			}
		}
		return false;
	}

	bool IsCurrentCultureRTL()
	{
		const FCulturePtr Culture = FInternationalization::Get().GetCurrentCulture();
		return Culture.IsValid() && IsRTLCulture(Culture->GetName());
	}

	bool IsTextRTLExtent(const FString& Text)
	{
		int32 RTLCount = 0;
		int32 LTRCount = 0;

		for (int32 Index = 0; Index < Text.Len(); )
		{
			const UChar32 C = Text.GetCharArray()[Index];
			// UTF-16 surrogate pairs
			if (C >= 0xD800 && C <= 0xDBFF && Index + 1 < Text.Len())
			{
				const UChar32 Low = Text.GetCharArray()[Index + 1];
				const UChar32 Full = ((C - 0xD800) << 10) + (Low - 0xDC00) + 0x10000;
				if (IsRTLCodePoint(Full)) { ++RTLCount; }
				Index += 2;
				continue;
			}
			if (IsRTLCodePoint(C))      { ++RTLCount; }
			else if (IsLTRLetter(C))    { ++LTRCount; }
			++Index;
		}

		// Tie goes to the base culture direction being RTL-neutral (LTR here).
		return RTLCount > LTRCount;
	}

	bool ShouldRenderRTL(const FDialogueNode& Node)
	{
		if (Node.bForceRTL)
		{
			return true;
		}
		if (IsCurrentCultureRTL())
		{
			// Base direction is RTL; only mixed content needs the extent test.
			return true;
		}
		return IsTextRTLExtent(Node.Text.ToString());
	}

	FString ApplyDirectionalIsolates(const FString& Logical)
	{
		// Wrap LTR runs (Latin letters, digits, punctuation clusters) inside RTL text
		// with LRI (U+2066) ... PDI (U+2069), which is what a compliant renderer needs.
		const TCHAR LRI = 0x2066;
		const TCHAR PDI = 0x2069;

		FString Out;
		Out.Reserve(Logical.Len() + 16);

		bool bInLTRRun = false;

		auto CloseRun = [&]()
		{
			if (bInLTRRun)
			{
				Out.AppendChar(PDI);
				bInLTRRun = false;
			}
		};

		for (int32 Index = 0; Index < Logical.Len(); ++Index)
		{
			const UChar32 C = Logical.GetCharArray()[Index];
			const bool bIsLTR = IsLTRLetter(C) || IsDigit(C) ||
				(C == ' ') || C == '.' || C == ',' || C == '@' || C == '_' ||
				C == '-' || C == '/' || C == ':';

			if (bIsLTR)
			{
				if (!bInLTRRun)
				{
					Out.AppendChar(LRI);
					bInLTRRun = true;
				}
				Out.AppendChar(C);
			}
			else
			{
				CloseRun();
				Out.AppendChar(C);
			}
		}
		CloseRun();

		return Out;
	}

	FString ToVisualOrder(const FString& Logical, bool bIsRTL)
	{
		if (!bIsRTL)
		{
			return Logical;
		}

		// Tokenize into runs: RTL run | LTR run | digit run | neutral
		struct FRun
		{
			FString Text;
			bool bRTL = false;
			bool bWeak = false;  // digits & neutrals keep relative order
		};

		TArray<FRun> Runs;
		FRun Current;

		auto Flush = [&]()
		{
			if (Current.Text.Len() > 0)
			{
				Runs.Add(Current);
				Current = FRun();
			}
		};

		for (int32 Index = 0; Index < Logical.Len(); ++Index)
		{
			const UChar32 C = Logical.GetCharArray()[Index];
			const bool bRTLC   = IsRTLCodePoint(C);
			const bool bDigitC = IsDigit(C);
			const bool bLTRC   = IsLTRLetter(C);

			if (bRTLC)
			{
				if (!Current.bRTL || Current.bWeak) { Flush(); Current.bRTL = true; }
				Current.Text.AppendChar(C);
			}
			else if (bDigitC)
			{
				if (!Current.bWeak || Current.bRTL) { Flush(); Current.bWeak = true; }
				Current.Text.AppendChar(C);
			}
			else if (bLTRC)
			{
				if (Current.bRTL || Current.bWeak) { Flush(); }
				Current.Text.AppendChar(C);
			}
			else
			{
				// Neutral: attach to whatever run is open, else start its own.
				Current.Text.AppendChar(C);
			}
		}
		Flush();

		// Reverse the run order; keep LTR and digit runs internally LTR.
		FString Out;
		for (int32 RunIndex = Runs.Num() - 1; RunIndex >= 0; --RunIndex)
		{
			const FRun& Run = Runs[RunIndex];
			if (Run.bRTL)
			{
				// Reverse the characters of this RTL run while preserving code point order
				// for surrogate pairs and combining marks is out of scope: the engine's
				// text shaper handles shaping, we only fix run ordering.
				FString Reversed;
				Reversed.Reserve(Run.Text.Len());
				for (int32 CharIndex = Run.Text.Len() - 1; CharIndex >= 0; --CharIndex)
				{
					Reversed.AppendChar(Run.Text[CharIndex]);
				}
				Out += Reversed;
			}
			else
			{
				Out += Run.Text;
			}
		}

		// Mirror paired punctuation for RTL display.
		for (int32 Index = 0; Index < Out.Len(); ++Index)
		{
			Out[Index] = MirrorPunctuation(Out[Index]);
		}

		return Out;
	}
}
