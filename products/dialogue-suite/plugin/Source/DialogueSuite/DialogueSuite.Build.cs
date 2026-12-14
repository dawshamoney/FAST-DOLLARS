// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — Runtime module build rules.

using UnrealBuildTool;

public class DialogueSuite : ModuleRules
{
	public DialogueSuite(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = ModuleRules.PCHUsageMode.UseExplicitOrSharedPCHs;

		// Faster iteration while developing the plugin; harmless for consumers
		// because the shipped build is produced by Fab's own compiler pass.
		bUseUnity = false;

		PublicIncludePaths.AddRange(
			new string[]
			{
				// ".../Public"
			}
		);

		PublicDependencyModuleNames.AddRange(
			new string[]
			{
				"Core",
				"CoreUObject",
				"Engine",
				"Slate",
				"SlateCore",
				"UMG",
				"InputCore"
			}
		);

		// Intentionally minimal. The CSV parser is hand-written (RFC4180 subset) so
		// the plugin has no dependency on the engine's CsvReader/Json modules, and
		// therefore nothing to break between engine versions.
		PrivateDependencyModuleNames.AddRange(
			new string[]
			{
				"CoreUObject",
				"Engine"
			}
		);
	}
}
