// Copyright (c) 2026. All Rights Reserved.
// Dialogue Suite Pro — Editor module build rules.

using UnrealBuildTool;

public class DialogueSuiteEditor : ModuleRules
{
	public DialogueSuiteEditor(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = ModuleRules.PCHUsageMode.UseExplicitOrSharedPCHs;

		bUseUnity = false;

		PublicDependencyModuleNames.AddRange(
			new string[]
			{
				"Core",
				"CoreUObject",
				"Engine",
				"UnrealEd",
				"DialogueSuite",
				"AssetTools",
				"Slate",
				"SlateCore",
				"InputCore",
				"ToolMenus",
				"EditorStyle",
				"EditorWidgets",
				"PropertyEditor",
				"GraphEditor",
				"Projects"
			}
		);

		PrivateDependencyModuleNames.AddRange(
			new string[]
			{
				"DesktopPlatform",
				"ContentBrowser",
				"EditorScriptingUtilities"
			}
		);
	}
}
