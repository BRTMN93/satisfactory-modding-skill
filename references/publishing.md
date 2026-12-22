# Publishing, ficsit.app, licenses, working with someone else's mod

Part of the `satisfactory-modding` skill. Markers: no marker = verified in practice, **[source]** = read from SML or game code, not tested, **[?]** = uncertain. Replace the parts in `<...>` with your own.

## ficsit.app (SMR)
- **When the user plans a new mod, search ficsit.app through the API, not with a web search engine.** The web search engine did not find any of the existing railway mods, including a mod with 60 thousand downloads. The API found them at once. Search with several words from the domain (for example: train, station, logistic, dispatch).
- Search through the API. Several queries at once are separated by aliases (`a:`, `b:`):
  ```bash
  curl -s https://api.ficsit.app/v2/query -H "Content-Type: application/json" \
    -d '{"query":"{ a: getMods(filter: {search: \"train\", limit: 40, order_by: downloads, order: desc}) { mods { name mod_reference short_description downloads } } }"}'
  ```
- A `getModByReference` that returns `null` means the mod reference is free.
- The mod owner publishes releases.
- Each game branch (EA/EXP) has a compatibility state flag (e.g. `Works`, `Damaged`, `Broken`) and a note. The owner or the SMR moderators set it.
- Check a mod's state through the API:
  ```bash
  curl -s https://api.ficsit.app/v2/query -H "Content-Type: application/json" \
    -d '{"query":"{ getModByReference(modReference: \"<Ref>\") { name downloads compatibility { EA { state note } EXP { state note } } latestVersions { release { version } } authors { role user { username } } } }"}'
  ```
- **The release package.** Alpakit Release builds all targets and writes one merged zip with `Windows\` (the Steam and the EGS DLLs together), `WindowsServer\` and `LinuxServer\` (`references/build-install-debug.md`, "Release packaging"). Seen in a packaged zip on disk, and in the ficsit.app API, where the SML 3.12.0 release lists the targets `Windows`, `WindowsServer` and `LinuxServer`. ficsit.app keeps one archive per target; SMM's cache names them `<ModRef>_<ver>_<Target>.zip`. Steam and EGS are not separate targets. (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
  - **[?]** Whether ficsit.app rejects a zip that lacks a target, or only shows such a mod as incompatible with servers (the version page has a "Server" column).
- ficsit.app accepts and approves a version whose zip has only the `Windows` target (no `WindowsServer`, no `LinuxServer`); the API then lists `targets { targetName }` = `Windows` only. SMM refuses such a version in a profile that is used by both a game installation and a dedicated-server installation: the profile's `required_targets` in SMM's `metadata.json` (debug zip) become `["Windows", "WindowsServer"]`, and the install fails with `So, because installing <Mod> (<ModRef>) "<version>" and <Mod> (<ModRef>) "<version>" is forbidden, version solving failed.` Fix for the user: give the server installation its own profile; the game's profile then requires `Windows` only. Ship a client-only version knowing that players who share one profile between game and server see this error and stay on the older version. Evidence: SMM log `failed to install ... "version":"<version>" ... is forbidden`, `metadata.json` `required_targets`, API `getModByReference { versions { targets } }`. This answers the **[?]** in the release package paragraph for the ficsit.app side. (2026-11-21, game 520140, SML 3.12.1, SMM 3.2.0)
- Uploading the same version number twice on ficsit.app (two "New Version" uploads of one zip, both approved) breaks SMM for that mod: SMM 3.2.0 logs `"failed to insert mod version into local registry","mod":"<Mod>","version":"<x.y.z>","err":"constraint failed: UNIQUE constraint failed: versions.mod_reference, versions.version (2067)"` and resolves the profile to the previous version, so players silently keep getting the old release. Check the API right after an upload (`versions { id version created_at }`): two rows with one version number mean deleting one of them on ficsit.app at once; after the deletion and an SMM restart the log shows `downloading mod … <x.y.z>` for every target the installs need. Evidence: SMM log `downloading mod … <Mod> … <previous version>` while two `<x.y.z>` rows were in the API, and `<x.y.z>` downloaded for `Windows` and `WindowsServer` right after one was deleted. (2026-11-22, game 520140, SML 3.12.1, SMM 3.2.0)
- **[?] Uploading a version** (docs.ficsit.app, UploadToSMR and the 3.12 guide; API field names checked, the rest not tried):
  - The mod reference cannot change once the mod page exists. A Hidden mod sends no Discord notice, so unhide it before the first version.
  - A C++ mod waits for automated approval (about 1 to 3 minutes); a Blueprint-only mod is instant.
  - After the upload set Compatibility to `Works` for both branches. The API fields are `compatibility { EA EXP }`; SML shows `Works` for both. There is also a controller-compatibility field, default `Untested`.
  - The first changelog lines go to the Discord channel #mod-updates. Read the ficsit.app Content Policy. The help page has a `.uplugin` validator.
  - An update is: bump `SemVersion` and `VersionName`, the SML dependency and `GameVersion`; never lower the version.
  - **ficsit.app refuses a version whose `.uplugin` `"Version"` (the integer) differs from the major number of `"SemVersion"`.** Upload error: "failed to validate multi-target plugin: SemVer major version should match Version". A patch release (x.y.z → x.y.z+1) keeps `"Version"` as it was; only `SemVersion` and `VersionName` change. (2026-12-01, ficsit.app, SML 3.12.1)
  - Uploading new versions is blocked until the questions about network activity (transparency) and generative-AI use are answered.
  - **Tags** are set by moderators on the Edit Mod page; SMM filters by tag (all or any), although one docs page says it cannot.
  - **Prerelease:** SMM never installs a version such as `1.2.0-beta` by itself; a tester picks it under "Change version" (the left half locks the exact version, the right half means that version or newer). That makes a beta channel possible.
  - **Release notes for a mod that places, moves or configures base-game buildings:** state that changes can remain in a save after the mod is uninstalled. The docs know of two broken saves in modding history, repaired with a save editor from ficsit.app/tools. Test on copies of saves (`SKILL.md`, rule 11). (2026-10-24, game 513885, SML 3.12.0, docs.ficsit.app)
  - **ficsit.app refuses a dependency range with `~` in `Plugins[].SemVersion`**, although SML itself reads it (`references/mod-structure.md`, "Version range syntax"). The upload form says only `invalid <Mod>.uplugin`, without the field. It validates the file with `https://api.ficsit.app/static/uplugin-json-schema.json`; the pattern of that field takes a full `X.Y.Z` alone or after `<=`, `<`, `>`, `>=` or `^`, so ranges of two parts, `1.2.x`, `=` and hyphen ranges fail too. A range that stays below the next minor and passes the schema is `<X.(Y+1).0`, for example `<3.13.0`; unlike `~3.12.1` it also lets an older SML through. The schema's `items` is an array, so a draft-07 validator checks only the first entry of `Plugins`. Evidence: an upload refused with `~3.12.1`; the downloaded schema fails that file and passes the same file with `^3.12.1` and with `<3.13.0`. **[?]** An upload with `<3.13.0` was not seen yet. (2026-12-22, game 588266, SML 3.12.1)
- **A mod page that exists on ficsit.app without any uploaded version is still returned by the public API, so a non-null `getModByReference` does not mean a version is out.** `{ getModByReference(modReference: "<Ref>") { id approved hidden created_at last_version_date versions { version approved } } }` returns `"approved":true,"hidden":true,"last_version_date":"0001-01-01T00:00:00Z","versions":[]` for such a page, and REST `GET https://api.ficsit.app/v1/mod/<mod id>/versions` returns `{"data":[],"success":true}`. So the versions list shows before a first release whether anything was uploaded under a higher number (SMM would then not offer a lower one). Evidence: both responses for an author's hidden page with no upload, queried without login. **[?]** Whether a version uploaded but still waiting for approval shows up in these unauthenticated queries was not checked; the author's panel is the final word. (2026-11-03, ficsit.app API v1/v2)
- The public ficsit.app GraphQL API answers a mod's own unauthenticated question from inside the packaged game: `POST https://api.ficsit.app/v2/query` with `Content-Type: application/json` and the body `{"query":"{getModByReference(modReference:\"<Ref>\"){latestVersions{release{version}}}}"}` returns `{"data":{"getModByReference":{"latestVersions":{"release":{"version":"x.y.z"}}}}}`, under 100 bytes. A mod can use it for an "update available" notice. Treat the answer as untrusted: check the HTTP code, cap the size, parse with the `Try` getters (a GraphQL error comes as code 200 with `"data":null`; a mod without a release has `"release":null`) and run the version string through a plain `x.y.z` check before `FVersion::ParseVersion` (SML's parser ends the game on a too big number). Evidence: game log `Update check: newest release 1.5.1, own version 1.6.0` in a UI test run and a manual run of the packaged game. (2026-12-05, game 523335, SML 3.12.1)
- A mod that was taken off ficsit.app answers the public GraphQL API (`https://api.ficsit.app/v2/query`, `getModByReference(modReference:"<Mod>")`) with `"data":{"<alias>":null}` and an `errors` entry `"message":"ent: mod not found","path":["<alias>"]`; the REST `https://api.ficsit.app/v1/mod/<Mod>` answers `{"error":{"message":"mod not found","code":200},"success":false}`. Other aliases of the same query still get their data, so one bad reference does not spoil a grouped question. SMM's download cache (`%LOCALAPPDATA%\ficsit\downloadCache\<Mod>_<version>_Windows.zip`) still holds a removed mod's zip. Evidence: query with four aliases, one of them a removed mod, 2026-12-09. (2026-12-09, versions n/a)

## Licenses and forks
- Before forking or releasing someone else's mod, check the license: `gh api repos/O/R/license --jq .license.spdx_id`.
- GPL-3.0 allows releasing a fork, but you must keep the license, make the source available and credit the author.
- A fork is released under a **different mod reference**.
- First try to contact the author: an issue or PR, the Satisfactory Modding Discord, ficsit.app.

## Contributing to someone else's mod (GitHub)
- Reconnaissance: `gh issue list`, `gh pr list` and `view` with `-R o/r --json … --jq …`. Someone may have already fixed the same thing. If so, credit them in the description.
- Fork and PR:
  ```
  gh repo fork o/r --clone=false --default-branch-only
  git remote add fork <url>
  git push -u fork <branch>
  gh pr create -R o/r --base <default> --head <you>:<branch> --body-file description.md
  ```
  Mod repositories often have a default branch other than `master`.
- Send fixes and new features as separate PRs, and within a PR as separate commits, so that the author can reject a part.
- A PR that depends on a previous one targets the author's default branch and contains the previous one's commits. Write in the description "Stacked on #N, only the last commit is new".
- Mod repositories usually have no CI, so **test evidence goes into the PR description**: the engine tag, the game changelist, the build target, the save size, the measured numbers and what you did not test.
- Describe other people's findings that you carry over in the commit ("Thanks to X for finding this, see X/Repo@sha"). This does not make them co-authors.

## Your own mod's repository
- **Before the first push, scan the repository's whole history for absolute paths with a user name and for the AI tool's local folders** (for example a path into the user's profile that a test script used to find a packaging script). Committed scripts take such paths from a parameter or an environment variable. A path found after the push needs a rewrite of the history. Evidence: a mod repository's history was rewritten before its first push to remove such paths from every commit. (2026-10-03, game 502094, SML 3.12.0)
