# Findings inbox: core

New knowledge and corrections waiting to be folded into the core files (`references/`, `SKILL.md`). Entries of a domain go to its own inbox `learned/<domain>.md` (`references/learning.md`, section 1). Format and rules: `references/learning.md`. Add entries under the heading of their target file; create the heading if it is missing.

## Entries

## references/testing-environment.md

- A test that saves, leaves to the menu and loads the save again at once can crash the game 2 ms after `Load map complete`, in the game's own code: `Fatal error: [...ScriptCore.cpp] [Line: 1533] Failed to find function Client_OnEnumerateSaveGamesCompleted in WidgetBlueprintGeneratedClass <some widget>`. The game thread's stack holds only game and engine modules, no mod. Seen once in a run with `-nullrhi` and a fixed 1/60 step; the same scenario passed the same load in another run. **[?]** The menu asks for the list of saves (`AFGAdminInterface::EnumerateSaveGames`), the map changes before the answer comes, and the answer is delivered to the memory of the destroyed object. Read the call stack of such a crash before blaming the mod, and repeat the run. (2026-12-29, game 588266, SML 3.12.1)
