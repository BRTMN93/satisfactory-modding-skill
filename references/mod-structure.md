# Project and mod structure

Part of the `satisfactory-modding` skill. Markers: no marker = verified in practice, **[source]** = read from SML or game code, not tested, **[?]** = uncertain. Replace the parts in `<...>` with your own.

Contents: Project and mod structure; Where mods live and game features; The .uplugin file; Build.cs, modules and libraries; AccessTransformers and config files

## Project and mod structure

**Plugins in the starter project** (the `Mods/` directory):
- `SML`: runtime.
- `SMLEditor`: Blueprint Hook and Mixin editors, "Generate C++ Config Struct Header", recipe editor and linter. docs.ficsit.app calls the config menu entries "Generate C++ Configuration Header" and "Regenerate Configuration Structs"; in SML 3.12 they are "Generate C++ Config Struct Header" and "Regenerate Config Struct" (`SMLEditorModule.cpp:42,48`).
  - **[source]** More tools in `Mods/SMLEditor/Content`: Mass Asset Reparenter (`/SMLEditor/Utils/AssetAction_MassReparent`; right click assets, Scripted Asset Actions; save first), Mod Configuration Previewer (`/SMLEditor/MenuPreview/`), an ADA message extractor and a research tree editor. Files seen, tools not run. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- `Alpakit`: mod wizard, packaging, copying to the game and launching.
- `AccessTransformers`: access to private members of the game.
- `WwisePatches`: Wwise patches, applied automatically at build (`references/setup.md`, "Project location first, then the Wwise integration").
- `GameFeatures/ExampleMod`: example mod.

## Where mods live and game features

**Where mods live:** `Mods/<Mod>` or `Mods/GameFeatures/<Mod>`.
- Alpakit creates game feature mods in `GameFeatures`, and a game feature mod has to stay there: packaging chooses the output folder from where the plugin lies (`PackagePlugin.cs:231-247`), and the game takes it as a game feature only from `Mods\GameFeatures`.
- **[source]** A game feature is for a mod with content to register. A code-only library mod without content may live in `Mods/<Mod>`: packaging only picks the output path by folder (`PackagePlugin.cs:231-244`), and the Alpakit templates "Blueprint Library (Advanced)" and "C++ & Blueprint Library (Advanced)" have no `game_feature` (`Alpakit/Templates/templates.json`). The engine gives a plugin without content a transient GameFeatureData (`GameFeaturePluginStateMachine.cpp:3220`). (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- A game feature mod needs a `UFGGameFeatureData` asset named like the plugin, in the root of `Content`. The engine tries `/<Plugin>/GameFeatureData.GameFeatureData` first, then `/<Plugin>/<Plugin>.<Plugin>` (`GameFeaturePluginStateMachine.cpp:3225-3228`) **[source]**.
- The `.uplugin` needs `"BuiltInInitialFeatureState": "Active"` and no `ExplicitlyLoaded`. **[source]** A hand-written game feature `.uplugin` must follow this: Alpakit's template leaves `ExplicitlyLoaded` out on purpose (comment at `GameFeatureModTemplateDescription.cpp:35`: with it the paks are never loaded). This is also why `Cannot mount plugin localization for '<Mod>' as the plugin isn't explicitly loaded` is harmless. An imported source mod becomes a game feature when it has an asset named like the mod reference in `Content`; its folder then goes under `Mods\GameFeatures`. (2026-10-24, game 513885, SML 3.12.0)

**Asset folders and the GameFeatureData scan rules [source].** A mod's data assets of the types below are found only if the `UFGGameFeatureData` asset has a rule (`PrimaryAssetTypesToScan`, engine `GameFeatures/Public/GameFeatureData.h`) whose folder covers the asset. The Alpakit wizard writes these rules into the new mod's GameFeatureData (`Mods/Alpakit/Config/DefaultAlpakit.ini:3-9`, applied in `Alpakit/Private/GameFeatureModTemplateDescription.cpp:49-57`):
- `FGSchematic`: `/<Mod>/Schematics`; `FGResearchTree`: `/<Mod>/Schematics/Research`,
- `FGUserSetting`: `/<Mod>/Settings`; `FGMessage`: `/<Mod>/Narrative`,
- `FGRemoteCallObject`: `/<Mod>/Buildable` and `/<Mod>/-Shared/Blueprint`; `FGIconLibrary`: `/<Mod>/-Shared/Blueprint`,
- `FGChildInputMappingContext`: `/<Mod>/Inputs`.
- An asset of such a type in any other folder is silently ignored: a message never plays, a setting, RCO or child input context is not found, with no log error. Tested for `FGUserSetting` (the other types are **[source]**): two assets cooked into the mod's pak, the one in the rule's folder is a registered primary asset and the game's user settings find it, the one in another folder exists as a package but is neither registered nor found (`<A> package exists=1`, `<B> package exists=1`, `primary FGUserSetting with <Mod>: [FGUserSetting:<A>]; game settings find A=1 B=0`; `UFGGameUserSettings::FindUserSetting`, what the options menu reads; the menu itself was not looked at). A mod not made by the wizard needs the rules added by hand in the GameFeatureData asset; the simplest source is a fresh "Blueprint Only" Alpakit template.
- The base game scans 12 types (starter project `Config/DefaultGame.ini:140-154`): FGSchematic, FGResearchRecipe, FGResearchTree, FGUserSetting, FGMessage, FGIconLibrary, FGRemoteCallObject, FGGamePhase, FGOnboardingStep, FGResourceNodeData, FGChildInputMappingContext, FGNoise. docs.ficsit.app lists 7. The example mod's GameFeatureData scans FGUserSetting, FGMessage, FGIconLibrary and FGChildInputMappingContext.
- A mod module that registers the content in code is the alternative when content is conditional or only some assets should load. The GameFeatureData action "Add Components" was reported broken as of game 1.2 **[?]**; "Add World Partition Content (Content Bundle)" is not used by mods **[?]**. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)

## The .uplugin file

**`.uplugin`: fields that SML reads** (`ModLoadingLibrary.cpp:24-100`):
- `SemVersion`: the mod version. On release, bump it together with `VersionName`.
- `GameVersion`: range of game changelists, e.g. `">=491125"`. The current value is in `Source/FactoryGame/currentVersion.txt`.
- `Plugins[].SemVersion`: required version of a dependency, e.g. SML `"^3.12.0"`. A mismatch of a dependency or of the game is Fatal outside the editor.
- `Plugins[]` entry fields **[source]**: `Enabled` is mandatory (engine `PluginReferenceDescriptor.cpp:151`). `Optional: true` makes SML skip the version check when that plugin is absent (`ModLoadingLibrary.cpp:240-243`). `BasePlugin: true` marks a non-mod engine plugin; Alpakit then omits `SemVersion` (`ModMetadataObject.cpp:161-190`; `SML.uplugin` uses it for EnhancedInput). SMM does not try to download `BasePlugin` entries **[?]** (docs only). (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- `RequiredOnRemote`: `true` by default. `false` means a client-only or server-only mod.
  - **[source]** The mod-list check runs in both directions (since SML 3.9): the server checks the client's list and the client checks the server's (`SMLNetworkManager.cpp:143-194`). A client-only mod that keeps `RequiredOnRemote: true` is rejected by a server that does not have it. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- `RemoteVersionRange`: `>=SemVersion` by default (`ModLoadingLibrary.cpp:20,36`, `CreateRangeWithMinVersion(Version)`). docs.ficsit.app (ReleaseMod) says the default is "exactly the same version" on both sides; in SML 3.12 it is `>=SemVersion` (`ModLoadingLibrary.cpp:20,36`).
- `FriendlyName`, `Description`, `CreatedBy`, `DocsURL`, `SupportURL`: shown in the mod list.
- `Version` (integer, the engine's field) next to `SemVersion` **[source]**: SML ignores `Version` when `SemVersion` parses (`ModLoadingLibrary.cpp:18,28-36`). The Alpakit **Edit** dialog (mod list) writes the `.uplugin` and sets `Version` to the major of `SemVersion` on every edit (`ModMetadataObject.cpp:123-133`); it also offers one-click fixes when the SML dependency or `GameVersion` is out of date (`AlpakitEditModDialog.cpp:45-101`, `AlpakitReleaseWidget.cpp:14-150`). docs.ficsit.app says the two should match; ficsit.app checks it (`references/publishing.md`, "ficsit.app refuses a version"). (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- A mod reference is the plugin name.
- **Mod icon [source]:** SML loads only `<Mod>\Resources\Icon128.png` and does not check its size (`ModLoadingLibrary.cpp:386-397`); docs ask for a square image of at least 128 px. The file reaches the package only through `Config/PluginSettings.ini` with `[StageSettings]` and `+AdditionalNonUSFDirectories=Resources` (the Alpakit templates and the example mod have it; SML adds `Config`). Without it the log says `LogSatisfactoryModLoader: Error: Failed to load icon for plugin <Mod>` and the mod list shows a placeholder. The same key ships any other extra folder; add a line, do not replace the existing one, or the icon is lost. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- **Packaging edits the staged `.uplugin`:** it adds `"GameFeature": true` (`PackagePlugin.cs:291-303`; tested: staged `.uplugin` has the field, the source one has none) and rewrites the `BuildId` in every `.modules` file to `SML` **[source]** (`:279-281`). Do not write `GameFeature` in the source `.uplugin`. SMM and manual installers use that field to choose `Mods\GameFeatures\<Mod>` or `Mods\<Mod>` **[source]** (`PackagePlugin.cs:297`); the folder name has to equal the plugin name, and SML itself goes to `Mods\SML`. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- Version range syntax: `^ ~ >= <= < > =`, `1.2.x`, hyphen range (`SemVersion.h`).
  - **[source]** `^` with major 0 stops at the next minor: `^0.1.2` means `<0.2.0`, `^0.0.3` means `<0.0.4` (`SemVersion.cpp:133-167`). Start a mod at `1.0.0`, or the range of your own mod is narrower than expected.
  - **[source]** A prerelease version such as `1.0.0-beta.1` parses (`SemVersion.cpp:6,693`). SMM never installs a prerelease by itself **[?]** (`references/publishing.md`). (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)

```json
"SemVersion": "1.0.0", "VersionName": "1.0.0", "GameVersion": ">=491125", "RequiredOnRemote": true,
"Modules": [{ "Name": "MyMod", "Type": "Runtime", "LoadingPhase": "Default" }],
"Plugins": [{ "Name": "SML", "Enabled": true, "SemVersion": "^3.12.0" }]
```
docs.ficsit.app (ReleaseMod) shows an example `.uplugin` with SML `^3.9.0`, `GameVersion >=365306` and module `LoadingPhase: PostDefault`; in SML 3.12 / game 513885 use SML `^3.12.0`, a `GameVersion` from `currentVersion.txt`, and `Default`, which is what Alpakit writes (`AlpakitEditModDialog.cpp:319`, `ModWizardDefinition.cpp:103`); only SML itself loads in `PostDefault`.

## Build.cs, modules and libraries

**`Build.cs`**
- Start from `Mods/Alpakit/Templates/CPPAndBlueprintBlank/Source/PLUGIN_NAME/PLUGIN_NAME.Build.cs`.
- Set `CppStandard = CppStandardVersion.Cpp20` and `PCHUsage = UseExplicitOrSharedPCHs`.
- Public dependencies: Core, CoreUObject, Engine, DeveloperSettings, PhysicsCore, InputCore, GeometryCollectionEngine, AnimGraphRuntime, AssetRegistry, NavigationSystem, AIModule, GameplayTasks, SlateCore, Slate, UMG, RenderCore, CinematicCamera, Foliage, NetCore, GameplayTags, Json, JsonUtilities, **FactoryGame, SML**. For the Editor target, AnimGraph is added.
- **`DummyHeaders` is left out of the list above: a module that links it does not load on a Linux dedicated server.** The server ships no such library, and the link puts it in the module's needed libraries. Leaving it out of `PublicDependencyModuleNames` fixed it, for mods that need nothing from it. `readelf -d <module>.so` shows whether the entry is there. Evidence: `LogCore: Warning: dlopen failed: libFactoryServer-DummyHeaders-Linux-Shipping.so: cannot open shared object file: No such file or directory`; the same mod loaded after the change. (2026-12-08, game 523335, SML 3.12.1)
- Private dependency `RHI`, if you use RHI.
- Module: `IMPLEMENT_MODULE(FMyModModule, MyMod)`.
- A `PrivateDependencyModuleNames.Add("FactoryDedicatedClient")` in a mod's `Build.cs` (used only by test code that joins a dedicated server) made the mod's per-frame work measurably slower in the packaged game, with no code path of the hot loop touching that module. Evidence: the same synthetic load test (500 stations, 200 trains) gave the mod's longest per-frame step 1.22 to 1.53 ms with 35 to 37 of 60 steps over 1 ms on three builds with the dependency, and 0.71 to 1.15 ms with 0 to 2 of 60 over 1 ms on builds without it, including the same source with only the dependency (and the code using it) switched off. The cause is not known **[?]** (code layout or the module's load-time work). Test-only game-module dependencies can sit behind a `Build.cs` switch that is off in release builds, with the code that uses them under a matching definition (`PrivateDefinitions.Add("<MOD>_WITH_X=0")`, `#if <MOD>_WITH_X`). (2026-10-24, game 513885, SML 3.12.0)
- **[source]** The game plugin `AbstractInstance` (`StarterProject/Plugins/AbstractInstance`, Runtime module, `LoadingPhase: PreDefault`, no `TargetAllowList`) is a public, unconditional dependency of `FactoryGame` (`FactoryGame.Build.cs`), so a mod module may depend on it on every target, the dedicated servers included (its DLL ships with the Windows dedicated server: `FactoryGame/Plugins/AbstractInstance/Binaries/Win64/FactoryServer-AbstractInstance-Win64-Shipping.dll`). Unlike `FactoryDedicatedClient` it needs no per-target guard. Adding it to a mod's `Build.cs` makes every build print `Warning: Plugin '<Mod>' does not list plugin 'AbstractInstance' as a dependency` (a warning, not an error); it does not go into the `.uplugin` `Plugins` list, which SML checks as mods. Not checked: the Linux server files. Evidence: the plugin's `.uplugin`, `FactoryGame.Build.cs:64`, the UAT log of a Steam build. (2026-10-25, game 513885, SML 3.12.0)

**Several C++ modules in one mod**
- A game feature mod with several C++ modules packages and loads with no change to the procedure. Observed: a mod with five `Runtime` modules in phase `Default`, listed in `Modules` in the `.uplugin`. The skill's packaging script worked unchanged (4 min 09 s, game already compiled earlier).
- The zip has a separate DLL and PDB for each module (`FactoryGameSteam-<Module>-Win64-Shipping.dll`) and one shared `FactoryGameSteam-Win64-Shipping.modules`.
- In the game the modules load in the order of the `.uplugin`, all in the same millisecond, before `Version check passed` and before the SML mod list.
- The compiler enforces the boundary between modules. A module that does not have `FactoryGame` in its `Build.cs` dependencies cannot include a game header: `fatal error C1083: Cannot open include file: 'FGTrain.h': No such file or directory`. This can be used to enforce that pure logic does not depend on game classes. Such a module needs only the dependencies `Core` and `CoreUObject`.
- Shared log category: see "Logging in the mod" in `references/debug-logs-crashes.md`.

**Third-party libraries in a mod** (docs.ficsit.app, `Development_Cpp_thirdparty`)
- Module `Mods/<Mod>/Source/ThirdParty/<Lib>Library/<Lib>Library.Build.cs` with `Type = ModuleType.External`, headers in `inc`, libraries in `lib/<Platform>`, and the module added to the mod's `PublicDependencyModuleNames`. SML does the static-library variant itself (`SML.Build.cs:48-60`).
- **[source]** DLLs or shared objects are staged with `RuntimeDependencies.Add("$(BinaryOutputDir)", Path.Combine(LibFolder, "*.dll"))` (variable `UEBuildModule.cs:787`, overload `ModuleRules.cs:404`).
- **[source]** Do not pass STL objects across the DLL boundary: UE replaces `new`/`delete`, and the crash reads `FMallocBinned2 Attempt to realloc an unrecognized block ... canary` (`MallocBinned2.cpp:898`).
- **[?]** A library that produces many warnings needs `AllowWindowsPlatformTypes.h`, `THIRD_PARTY_INCLUDES_START/END` and `push_macro("check")` with `#undef check` around its headers. Two mods with a third-party module of the same name clash in one project; put the library in a dependency mod. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)

**Calling another mod's `UFUNCTION`s without linking it:** `FindFirstObject<UClass>(TEXT("<ClassName>"))` or a `TObjectIterator<UClass>` by name finds the class once its module is loaded, an instance comes from `TObjectIterator<AActor>` (world actors) or the player's RCO list, `Object->FindFunction(FName)` gives the `UFunction`, a parameter block is built with `FMemory::Malloc(Function->ParmsSize)` plus `InitializeStruct`, each `FProperty` of the function (`TFieldIterator<FProperty>` with `CPF_Parm`) is filled with `ImportText_Direct` from a string (`FGuid` and `FString` import from their text forms), `Object->ProcessEvent(Function, Parms)` runs it and `CPF_ReturnParm`/`CPF_OutParm` properties are read back with `ExportText_InContainer`. With `nullptr` as the `Delta` object of `ExportText*` every field is written; with any other object, fields equal to the default are left out of the text. The same `ExportText_InContainer` on every `UPROPERTY` of the other mod's objects dumps their state (that is how a protocol version and an id format were read). Server RPCs (`Server_*`) run this way on a listen host like a direct call. A local variable named like the class (for example `Foo` for `UFoo`) shadowing a member is `C4458`, a compile error. (2026-11-06, game 517554, SML 3.12.0)

## AccessTransformers and config files

**AccessTransformers** (`Config/AccessTransformers.ini`, section `[AccessTransformers]`) give access to private and protected members of the game:
- `Friend=(Class="AFoo", FriendClass="UBar")`
- `Accessor=(Class="AFoo", Property="mX")`: generates `GetmX()` and `SetmX()`.
  - Tested with `Accessor=(Class="AFGBuildableTrainPlatformCargo", Property="mFreightCargoType")`: `Class` takes the name with its `A`/`U` prefix, and the getter is a member, called as `Platform->GetmFreightCargoType()`.
  - Adding the line did not force a rebuild of the game module: the next Alpakit packaging took 166 s, about as long as one without the change.
  - For a `UPROPERTY` field that only needs reading, reflection works without AccessTransformers: `FindFProperty<FEnumProperty>(Class, TEXT("mX"))->ContainerPtrToValuePtr<void>(Object)`.
  - **[source]** `Accessor` handles `UPROPERTY` fields only; a function or a non-`UPROPERTY` member gets nothing (`AccessTransformers.ubtplugin/Types/AccessTransformers.cs:83`, getter and setter at `:81-100`). A protected or private function needs `Friend=(Class="AFGResourceScanner", FriendClass="UMyClass")`. docs.ficsit.app (OreScanner) calls `GenerateNodeClustersAccessor`; no such symbol exists in the headers, and the real `GenerateNodeClusters()` is a protected non-`UFUNCTION` (`Equipment/FGResourceScanner.h:114`). (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
  - A `Friend` or `Accessor` line that matches no class (typo, or a class that is gone after a game update) fails the build in UHT, before any C++ compiles (tested with a `Friend` line, Shipping game target, `-WarningsAsErrors`): `<Mod>\Config\AccessTransformers.ini(2): Error: Unused friend access transformer AFGNieMa -> <FriendClass> requested by <Mod>`, then `Result: Failed (OtherCompilationError)` (code: `AccessTransformers/.../HookCodeGenExporter.cs:17-32`). **[source]** `Class` is matched with or without the prefix (`AFGFoo` or `FGFoo`, `HookClassGeneration.cs:43`); the `A`/`U` form is the one tested above. **[?]** UHT runs per target, so a stale line in one mod should break the packaging of every other mod in the same project; not tried with a second mod. (2026-10-24, game 513885, SML 3.12.0)
  - **[?]** docs.ficsit.app: fields declared only by forward declaration and engine classes are not supported; `Friend` and `Accessor` need a C++ rebuild, while the editor-only types below apply at editor start without one; after adding a line the compiler may still say "cannot access private member" until any line of the ini is touched (no timestamp tracking). This conflicts with nothing observed above (the 166 s run concerned the game module, not the mod's own module) but the mod module's recompile after an added line was not checked; it needs a test. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- Editor only: `BlueprintReadWrite=(Class="/Script/FactoryGame.FGSchematic", Property="mUnlocks")`, `BlueprintCallable=(...)`, `BlueprintType=(Struct)`.
  - **[source]** `EditAnywhere=(Class="/Script/FactoryGame.IconData", Property="...")` makes struct fields that the game declares `VisibleDefaultsOnly` editable (`AccessTransformersSubsystem.cpp:251-254`; the example mod's ini has four such lines for `FIconData`). A short class name in these editor lines still works but logs a "deprecated class specification" warning (`AccessTransformersSubsystem.cpp:45,81,119`). (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
- Access transformer class paths for lightweight-buildable data: `FInstanceData` and `UAbstractInstanceDataObject` live in the engine-plugin module `AbstractInstance`, so the paths are `/Script/AbstractInstance.InstanceData` and `/Script/AbstractInstance.AbstractInstanceDataObject`, not `/Script/FactoryGame.*`. `FGBuildable::mInstanceDataCDO` and `FGGameState::mIsTradingPostBuilt` are still in `/Script/FactoryGame`. Source: headers at changelist 520140 **[source]**, not yet confirmed by a packaged run.

**Other config files**
- `Config/Alpakit.ini`: which targets to package for, one `Targets=` line per target:
  ```
  [ModTargets]
  Targets=Windows
  Targets=WindowsServer
  Targets=LinuxServer
  ```
  The file is read as an array (`ModTargetsConfig.cpp:11-14`). A single piped value such as `Targets=Windows|WindowsServer|LinuxServer` matches no target, and because the list is not empty all three targets are turned off. A missing file or an empty list turns all three on. Tested by running Alpakit's own calls (`FConfigFile::Read`, `GetArray("ModTargets","Targets")`, `Contains(<name>) || Num()==0`) in the packaged game on both variants: `A1 pipe: Targets=[Windows|WindowsServer|LinuxServer] Windows=0 WindowsServer=0 LinuxServer=0` and `A1 lines: Targets=[Windows;WindowsServer;LinuxServer] Windows=1 WindowsServer=1 LinuxServer=1`. **[?]** What the Release button then does with the empty platform list (an error or an empty zip) was not seen: it needs the editor GUI, and `FModTargetsConfig` is not exported. (2026-10-24, game 513885, SML 3.12.0)
- Gameplay tags: `Config/Tags/*.ini`.

**Line endings and BOM:** in a repo with `core.autocrlf=true`, files in git have LF, and on disk they may have CRLF. Scripts that patch code must preserve the line ending style and the UTF-8 BOM. Read files as `utf-8-sig` and count bytes, because `grep -c $'\r'` in Git Bash can lie.
