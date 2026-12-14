// Copyright (c) 2026. All Rights Reserved.

#include "DialogueImportExport.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

namespace DialogueSuite
{
	namespace
	{
		const TCHAR* HeaderRow = TEXT("NodeId,Type,Speaker,Text,Next,Choices,Event,ForceRTL,EnterConditions");

		FString EscapeCSV(const FString& In)
		{
			FString Out = In;
			Out.ReplaceInline(TEXT("\""), TEXT("\"\""));
			const bool bNeedsQuote = Out.Contains(TEXT(",")) || Out.Contains(TEXT("\""))
				|| Out.Contains(TEXT("\n")) || Out.Contains(TEXT("\r"));
			return bNeedsQuote ? FString::Printf(TEXT("\"%s\""), *Out) : Out;
		}

		FString NodeTypeToString(EDialogueNodeType Type)
		{
			switch (Type)
			{
			case EDialogueNodeType::Choice: return TEXT("Choice");
			case EDialogueNodeType::Event:  return TEXT("Event");
			case EDialogueNodeType::End:    return TEXT("End");
			default:                        return TEXT("Line");
			}
		}

		EDialogueNodeType StringToNodeType(const FString& In)
		{
			if (In.Equals(TEXT("Choice"), ESearchCase::IgnoreCase)) return EDialogueNodeType::Choice;
			if (In.Equals(TEXT("Event"),  ESearchCase::IgnoreCase)) return EDialogueNodeType::Event;
			if (In.Equals(TEXT("End"),    ESearchCase::IgnoreCase)) return EDialogueNodeType::End;
			return EDialogueNodeType::Line;
		}

		FString CompareToString(EDialogueCompare Cmp)
		{
			switch (Cmp)
			{
			case EDialogueCompare::Equal:          return TEXT("==");
			case EDialogueCompare::NotEqual:       return TEXT("!=");
			case EDialogueCompare::Greater:        return TEXT(">");
			case EDialogueCompare::GreaterOrEqual: return TEXT(">=");
			case EDialogueCompare::Less:           return TEXT("<");
			case EDialogueCompare::LessOrEqual:    return TEXT("<=");
			case EDialogueCompare::IsSet:          return TEXT("set");
			case EDialogueCompare::IsNotSet:       return TEXT("!set");
			default:                               return TEXT(">=");
			}
		}

		EDialogueCompare StringToCompare(const FString& In)
		{
			if (In == TEXT("=="))  return EDialogueCompare::Equal;
			if (In == TEXT("!="))  return EDialogueCompare::NotEqual;
			if (In == TEXT(">"))   return EDialogueCompare::Greater;
			if (In == TEXT("<"))   return EDialogueCompare::Less;
			if (In == TEXT("<="))  return EDialogueCompare::LessOrEqual;
			if (In.Equals(TEXT("set"), ESearchCase::IgnoreCase))  return EDialogueCompare::IsSet;
			if (In.Equals(TEXT("!set"), ESearchCase::IgnoreCase)) return EDialogueCompare::IsNotSet;
			return EDialogueCompare::GreaterOrEqual;
		}

		/** Minimal RFC4180 splitter: handles quoted fields and doubled quotes. */
		TArray<FString> SplitCSVLine(const FString& Line)
		{
			TArray<FString> Fields;
			FString Current;
			bool bInQuotes = false;

			for (int32 i = 0; i < Line.Len(); ++i)
			{
				const TCHAR Ch = Line[i];
				if (Ch == TEXT('"'))
				{
					if (bInQuotes && i + 1 < Line.Len() && Line[i + 1] == TEXT('"'))
					{
						Current.AppendChar(TEXT('"'));
						++i;
					}
					else
					{
						bInQuotes = !bInQuotes;
					}
				}
				else if (Ch == TEXT(',') && !bInQuotes)
				{
					Fields.Add(Current);
					Current.Reset();
				}
				else
				{
					Current.AppendChar(Ch);
				}
			}
			Fields.Add(Current);
			return Fields;
		}

		/**
		 * Canonical choice encoding:  ChoiceId=Text>Target?cond1|cond2
		 *
		 * The '?' separates the target from the conditions, so choice text may
		 * freely contain '=' or '>' — only the first of each is a delimiter.
		 * Conditions are written ';'-joined because that is easier to read in a
		 * spreadsheet, and the importer accepts ';' or '|' on the way back.
		 */
		FString SerializeChoice(const FDialogueChoice& C)
		{
			FString CondStr;
			for (int32 i = 0; i < C.Conditions.Num(); ++i)
			{
				const FDialogueCondition& Cond = C.Conditions[i];
				if (i > 0) { CondStr += TEXT(";"); }
				CondStr += Cond.Key.ToString() + CompareToString(Cond.Compare);
				if (Cond.Compare != EDialogueCompare::IsSet && Cond.Compare != EDialogueCompare::IsNotSet)
				{
					CondStr += FString::SanitizeFloat(Cond.Value);
				}
			}
			FString Encoded = FString::Printf(TEXT("%s=%s>%s"),
				*C.ChoiceId.ToString(), *C.Text.ToString(), *C.TargetNodeId.ToString());
			if (!CondStr.IsEmpty())
			{
				Encoded += TEXT("?") + CondStr;
			}
			return Encoded;
		}

		bool ParseChoice(const FString& In, FDialogueChoice& Out, TArray<FString>& Errors, int32 Row)
		{
			// Canonical form:  ChoiceId=Text>Target?cond1;cond2
			//
			// Two ambiguities have to be resolved, and both are real in shipping
			// dialogue rather than theoretical:
			//   1. the text itself may contain '?'  ("Why are you here?")
			//   2. the text itself may contain '>'  ("ATK > 50? No.")
			// So the condition section is recognised only when the LAST '?' comes
			// after the LAST '>'. Anything else is part of the choice text.
			FString Body = In;
			FString CondPart;

			// Scan candidate '?' positions from the right. The first one whose tail
			// parses as a condition list (or is empty) starts the condition section.
			int32 SearchFrom = In.Len() - 1;
			while (SearchFrom >= 0)
			{
				const int32 Q = In.Find(TEXT("?"), ESearchCase::CaseSensitive, ESearchDir::FromEnd, SearchFrom);
				if (Q == INDEX_NONE)
				{
					break;
				}

				const FString Tail = In.RightChop(Q + 1);
				if (Tail.TrimStartAndEnd().IsEmpty() || DialogueSuite::IsConditionList(Tail))
				{
					Body     = In.Left(Q);
					CondPart = Tail;
					break;
				}
				if (Q == 0)
				{
					break;
				}
				SearchFrom = Q - 1;
			}

			FString Id, Rest;
			if (!Body.Split(TEXT("="), &Id, &Rest))
			{
				Errors.Add(FString::Printf(
					TEXT("Row %d: cannot parse choice '%s'. Expected ")
					TEXT("'id=Text>Target?cond1;cond2'. If this is the tail of a choice, ")
					TEXT("note that '|' separates choices and ';' separates conditions."),
					Row, *In));
				return false;
			}

			// Target is whatever follows the last '>' in the body; the text between
			// the first '=' and that '>' is free-form and may contain anything.
			FString Text  = Rest;
			FString Target;
			const int32 ArrowInBody = Rest.Find(TEXT(">"), ESearchCase::CaseSensitive, ESearchDir::FromEnd);
			if (ArrowInBody != INDEX_NONE)
			{
				Text   = Rest.Left(ArrowInBody);
				Target = Rest.RightChop(ArrowInBody + 1);
			}

			Out.ChoiceId    = FName(*Id.TrimStartAndEnd());
			Out.Text        = FText::FromString(Text.TrimStartAndEnd());
			Out.TargetNodeId = FName(*Target.TrimStartAndEnd());

			if (Out.ChoiceId.IsNone())
			{
				Errors.Add(FString::Printf(TEXT("Row %d: choice '%s' has an empty id."), Row, *In));
				return false;
			}

			if (!CondPart.TrimStartAndEnd().IsEmpty())
			{
				// In the Choices column '|' separates CHOICES, so conditions must use
				// ';'. A stray '|' here would already have been split into a second
				// choice, which is reported below as a malformed choice.
				TArray<FString> Conds;
				CondPart.ParseIntoArray(Conds, TEXT(";"), true);

				for (const FString& Raw : Conds)
				{
					const FString Token = Raw.TrimStartAndEnd();
					if (Token.IsEmpty())
					{
						continue;
					}

					static const TCHAR* Ops[] = { TEXT(">="), TEXT("<="), TEXT("=="), TEXT("!="), TEXT(">"), TEXT("<") };
					int32 OpPos = INDEX_NONE;
					FString Op;
					for (const TCHAR* Candidate : Ops)
					{
						const int32 Pos = Token.Find(Candidate, ESearchCase::CaseSensitive);
						if (Pos != INDEX_NONE) { OpPos = Pos; Op = Candidate; break; }
					}

					FDialogueCondition Cond;
					if (OpPos == INDEX_NONE)
					{
						// Bare token means "flag is set"; also accept an explicit "set:".
						const FString KeyToken = Token.StartsWith(TEXT("set:"), ESearchCase::IgnoreCase)
							? Token.RightChop(4) : Token;
						Cond.Key = FName(*KeyToken.TrimStartAndEnd());
						Cond.Compare = EDialogueCompare::IsSet;
					}
					else
					{
						Cond.Key = FName(*Token.Left(OpPos).TrimStartAndEnd());
						Cond.Compare = StringToCompare(Op);
						Cond.Value = FCString::Atof(*Token.RightChop(OpPos + Op.Len()).TrimStartAndEnd());
					}

					if (Cond.Key.IsNone())
					{
						Errors.Add(FString::Printf(
							TEXT("Row %d: choice '%s' has a condition with an empty key."), Row, *In));
						continue;
					}
					Out.Conditions.Add(Cond);
				}
			}

			return true;
		}
	}

	namespace
	{
		/** Key in a condition token: letters, digits, '_', '.', ':'. */
		bool IsValidConditionKey(const FString& Key)
		{
			if (Key.IsEmpty())
			{
				return false;
			}
			for (const TCHAR Ch : Key)
			{
				if (!FChar::IsAlnum(Ch) && Ch != TEXT('_') && Ch != TEXT('.') && Ch != TEXT(':'))
				{
					return false;
				}
			}
			return true;
		}

		/** Number at the tail of a condition token, possibly negative or decimal. */
		bool IsValidConditionValue(const FString& Value)
		{
			if (Value.IsEmpty())
			{
				return false;
			}
			int32 Index = 0;
			if (Value[0] == TEXT('-') || Value[0] == TEXT('+'))
			{
				Index = 1;
			}
			bool bSeenDigit = false;
			bool bSeenDot = false;
			for (; Index < Value.Len(); ++Index)
			{
				const TCHAR Ch = Value[Index];
				if (FChar::IsDigit(Ch))
				{
					bSeenDigit = true;
				}
				else if (Ch == TEXT('.') && !bSeenDot)
				{
					bSeenDot = true;
				}
				else
				{
					return false;
				}
			}
			return bSeenDigit;
		}
	}

	bool IsConditionList(const FString& Text)
	{
		const FString Trimmed = Text.TrimStartAndEnd();
		if (Trimmed.IsEmpty())
		{
			return false;
		}

		TArray<FString> Tokens;
		Trimmed.ParseIntoArray(Tokens, TEXT(";"), true);
		if (Tokens.Num() == 0)
		{
			return false;
		}

		static const TCHAR* Ops[] = { TEXT(">="), TEXT("<="), TEXT("=="), TEXT("!="), TEXT(">"), TEXT("<") };

		for (const FString& RawToken : Tokens)
		{
			const FString Token = RawToken.TrimStartAndEnd();
			if (Token.IsEmpty())
			{
				return false;
			}

			int32 OpPos = INDEX_NONE;
			FString Op;
			for (const TCHAR* Candidate : Ops)
			{
				const int32 Pos = Token.Find(Candidate, ESearchCase::CaseSensitive);
				if (Pos != INDEX_NONE && (OpPos == INDEX_NONE || Pos < OpPos))
				{
					OpPos = Pos;
					Op = Candidate;
				}
			}

			if (OpPos == INDEX_NONE)
			{
				const FString Key = Token.StartsWith(TEXT("set:"), ESearchCase::IgnoreCase)
					? Token.RightChop(4) : Token;
				if (!IsValidConditionKey(Key.TrimStartAndEnd()))
				{
					return false;
				}
			}
			else
			{
				if (!IsValidConditionKey(Token.Left(OpPos).TrimStartAndEnd()))
				{
					return false;
				}
				if (!IsValidConditionValue(Token.RightChop(OpPos + Op.Len()).TrimStartAndEnd()))
				{
					return false;
				}
			}
		}
		return true;
	}

	FString ExportToCSV(const UDialogueAsset* Asset)
	{
		if (!Asset)
		{
			return FString();
		}

		FString Out = FString(HeaderRow) + LINE_TERMINATOR;
		for (const FDialogueNode& Node : Asset->Nodes)
		{
			FString Choices;
			for (int32 i = 0; i < Node.Choices.Num(); ++i)
			{
				if (i > 0) { Choices += TEXT("|"); }
				Choices += SerializeChoice(Node.Choices[i]);
			}

			FString Conditions;
			for (int32 i = 0; i < Node.EnterConditions.Num(); ++i)
			{
				const FDialogueCondition& Cond = Node.EnterConditions[i];
				if (i > 0) { Conditions += TEXT(";"); }
				Conditions += Cond.Key.ToString() + CompareToString(Cond.Compare);
				if (Cond.Compare != EDialogueCompare::IsSet && Cond.Compare != EDialogueCompare::IsNotSet)
				{
					Conditions += FString::SanitizeFloat(Cond.Value);
				}
			}

			Out += FString::Join(TArray<FString>{
				EscapeCSV(Node.NodeId.ToString()),
				NodeTypeToString(Node.NodeType),
				EscapeCSV(Node.SpeakerName.ToString()),
				EscapeCSV(Node.Text.ToString()),
				EscapeCSV(Node.NextNodeId.ToString()),
				EscapeCSV(Choices),
				EscapeCSV(Node.OnEnterEvent.ToString()),
				Node.bForceRTL ? TEXT("1") : TEXT("0"),
				EscapeCSV(Conditions)
			}, TEXT(",")) + LINE_TERMINATOR;
		}
		return Out;
	}

	FImportResult ImportFromCSV(UDialogueAsset* Asset, const FString& CSV)
	{
		FImportResult Result;
		if (!Asset)
		{
			Result.Errors.Add(TEXT("Asset is null."));
			return Result;
		}

		TArray<FString> Lines;
		// Split on both CRLF and bare LF without relying on version-specific helpers.
		CSV.ReplaceInline(TEXT("\r\n"), TEXT("\n"));
		CSV.ReplaceInline(TEXT("\r"), TEXT("\n"));
		CSV.ParseIntoArray(Lines, TEXT("\n"), /*InCullEmpty*/ false);

		if (Lines.Num() < 2)
		{
			Result.Errors.Add(TEXT("CSV is empty or has no data rows."));
			return Result;
		}

		// Parse into a scratch array first. A file with errors must never destroy the
		// asset the writer has been working on — an importer that eats a morning's work
		// is worse than one that refuses.
		TArray<FDialogueNode> Parsed;
		TSet<FName> SeenIds;

		for (int32 LineIndex = 1; LineIndex < Lines.Num(); ++LineIndex)
		{
			const FString& Line = Lines[LineIndex];
			if (Line.TrimStartAndEnd().IsEmpty())
			{
				continue;
			}

			const TArray<FString> Fields = SplitCSVLine(Line);
			if (Fields.Num() < 4)
			{
				Result.Warnings.Add(FString::Printf(TEXT("Row %d: too few columns, skipped."), LineIndex + 1));
				continue;
			}

			FDialogueNode Node;
			Node.NodeId = FName(*Fields[0].TrimStartAndEnd());
			if (Node.NodeId.IsNone())
			{
				Result.Warnings.Add(FString::Printf(TEXT("Row %d: empty NodeId, skipped."), LineIndex + 1));
				continue;
			}
			if (SeenIds.Contains(Node.NodeId))
			{
				Result.Errors.Add(FString::Printf(TEXT("Row %d: duplicate NodeId '%s'."),
					LineIndex + 1, *Node.NodeId.ToString()));
				continue;
			}
			SeenIds.Add(Node.NodeId);

			Node.NodeType = StringToNodeType(Fields[1]);
			Node.SpeakerName = FText::FromString(Fields[2]);
			Node.Text = FText::FromString(Fields[3]);
			if (Fields.IsValidIndex(4)) { Node.NextNodeId = FName(*Fields[4].TrimStartAndEnd()); }
			if (Fields.IsValidIndex(6)) { Node.OnEnterEvent = FName(*Fields[6].TrimStartAndEnd()); }
			if (Fields.IsValidIndex(7)) { Node.bForceRTL = Fields[7].TrimStartAndEnd() == TEXT("1"); }

			if (Fields.IsValidIndex(5) && !Fields[5].TrimStartAndEnd().IsEmpty())
			{
				TArray<FString> RawChoices;
				Fields[5].ParseIntoArray(RawChoices, TEXT("|"), true);
				for (const FString& RawChoice : RawChoices)
				{
					FDialogueChoice Choice;
					if (ParseChoice(RawChoice, Choice, Result.Errors, LineIndex + 1))
					{
						Node.Choices.Add(Choice);
					}
				}
			}

			if (Fields.IsValidIndex(8) && !Fields[8].TrimStartAndEnd().IsEmpty())
			{
				TArray<FString> RawConds;
				// Accept ';' (this exporter) and '|' (hand authored) as separators.
				Fields[8].ParseIntoArray(RawConds, TEXT(";"), true);
				if (RawConds.Num() <= 1 && Fields[8].Contains(TEXT("|")))
				{
					RawConds.Reset();
					Fields[8].ParseIntoArray(RawConds, TEXT("|"), true);
				}
				for (const FString& RawCond : RawConds)
				{
					int32 OpPos = INDEX_NONE;
					FString Op;
					static const TCHAR* Ops[] = { TEXT(">="), TEXT("<="), TEXT("=="), TEXT("!="), TEXT(">"), TEXT("<") };
					for (const TCHAR* Candidate : Ops)
					{
						OpPos = RawCond.Find(Candidate);
						if (OpPos != INDEX_NONE) { Op = Candidate; break; }
					}

					FDialogueCondition Cond;
					if (OpPos == INDEX_NONE)
					{
						Cond.Key = FName(*RawCond.TrimStartAndEnd());
						Cond.Compare = EDialogueCompare::IsSet;
					}
					else
					{
						Cond.Key = FName(*RawCond.Left(OpPos).TrimStartAndEnd());
						Cond.Compare = StringToCompare(Op);
						Cond.Value = FCString::Atof(*RawCond.RightChop(OpPos + Op.Len()));
					}
					Node.EnterConditions.Add(Cond);
				}
			}

			Parsed.Add(Node);
			++Result.NodesImported;
		}

		Result.bSuccess = Result.Errors.Num() == 0 && Parsed.Num() > 0;

		if (Result.Errors.Num() > 0)
		{
			Result.Warnings.Add(FString::Printf(
				TEXT("Import aborted: the asset was NOT modified. Fix the %d error(s) above and retry."),
				Result.Errors.Num()));
			Result.NodesImported = 0;
			return Result;
		}

		if (Parsed.Num() == 0)
		{
			Result.Errors.Add(TEXT("No usable rows found; the asset was NOT modified."));
			return Result;
		}

		Asset->Nodes = MoveTemp(Parsed);

		if (Asset->StartNodeId.IsNone() || !Asset->FindNode(Asset->StartNodeId))
		{
			Asset->StartNodeId = Asset->Nodes[0].NodeId;
			Result.Warnings.Add(FString::Printf(
				TEXT("StartNodeId was empty or broken; defaulted to '%s' (the first row)."),
				*Asset->StartNodeId.ToString()));
		}

		// Report unreachable nodes exactly as the offline validator does, so CI and
		// the editor never disagree about a file.
		{
			TSet<FName> Reachable;
			TArray<FName> Queue;
			Queue.Add(Asset->StartNodeId);
			while (Queue.Num() > 0)
			{
				const FName Current = Queue[0];
				Queue.RemoveAt(0);
				if (Reachable.Contains(Current))
				{
					continue;
				}
				Reachable.Add(Current);

				const FDialogueNode* Node = Asset->FindNode(Current);
				if (!Node)
				{
					continue;
				}
				if (!Node->NextNodeId.IsNone())
				{
					Queue.Add(Node->NextNodeId);
				}
				for (const FDialogueChoice& Choice : Node->Choices)
				{
					if (!Choice.TargetNodeId.IsNone())
					{
						Queue.Add(Choice.TargetNodeId);
					}
				}
			}

			for (const FDialogueNode& Node : Asset->Nodes)
			{
				if (!Reachable.Contains(Node.NodeId))
				{
					Result.Warnings.Add(FString::Printf(
						TEXT("Node '%s' is unreachable from StartNodeId '%s'."),
						*Node.NodeId.ToString(), *Asset->StartNodeId.ToString()));
				}
			}
		}

		return Result;
	}

	bool ExportToFile(const UDialogueAsset* Asset, const FString& AbsolutePath)
	{
		const FString CSV = ExportToCSV(Asset);
		if (CSV.IsEmpty())
		{
			return false;
		}
		return FFileHelper::SaveStringToFile(CSV, *AbsolutePath, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
	}

	FImportResult ImportFromFile(UDialogueAsset* Asset, const FString& AbsolutePath)
	{
		FString Contents;
		if (!FFileHelper::LoadFileToString(Contents, *AbsolutePath))
		{
			FImportResult Result;
			Result.Errors.Add(FString::Printf(TEXT("Could not read '%s'."), *AbsolutePath));
			return Result;
		}
		return ImportFromCSV(Asset, Contents);
	}
}
