# Railways (domain)

Part of the `satisfactory-modding` skill. Open this domain only when the mod deals with trains, timetables, stations, platforms, tracks, signals or routes. Markers: no marker = verified in practice, **[source]** = read from SML or game code, not tested, **[?]** = uncertain. Replace the parts in `<...>` with your own.

Most of this domain was first read from game headers (changelist 491125, later checked against 502094) and asset stubs. The parts without a marker were tested in the packaged game 502094 with SML 3.12.0 on a single player host: a test scenario wrote timetables from code and logged the train's delegates next to its state polled every 0.1 s. Check names against the current headers (the skill's base is changelist 513885, later entries are dated) (see `patterns-and-pitfalls.md`).

Symptom or question, then the files to open first (in order):

| Symptom or question | Open first |
|---|---|
| A train does not leave a station, or leaves late | `domains/railroad/timetable-docking.md`, `domains/railroad/docking-phase-crane.md`, `domains/railroad/driving-timetable.md`, then `domains/railroad/signal-hooks.md` (held at a signal) |
| A train stands at a signal for good (`SDLE_LongWaitAtSignal`) | `domains/railroad/signal-hooks.md`, `domains/railroad/scheduler.md`, `domains/railroad/signals.md` |
| A signal shows stop or an error where the placement looks right (`RBV_NoExitSignals`) | `domains/railroad/signal-placement.md` |
| A train stops short of the end of a route of your own | `domains/railroad/own-routes.md`, `domains/railroad/route-autopilot.md` |
| The autopilot picks a wrong route or finds none | `domains/railroad/route-search.md`, `domains/railroad/route-autopilot.md` |
| A train is too slow, brakes too early or must be limited from code | `domains/railroad/autopilot-speed-atc.md` |
| Belts or pipes stop at a platform | `domains/railroad/timetable-docking.md` |
| Which events and data are available for trains, stations, platforms, signal aspects | `domains/railroad/data-events.md` |
| Two-way single track, push-pull | `domains/railroad/push-pull-lines.md` |
| A test needs a railway layout | `domains/railroad/layouts-from-code.md`, `domains/railroad/test-layouts.md` |
| Station, signal or locomotive window | `domains/railroad/ui-windows.md` |

| Open when the mod deals with | File |
|---|---|
| Where to get data (subsystem, stations, trains, platforms, cargo), events available without hooks | `domains/railroad/data-events.md` |
| Timetables, docking rules in practice | `domains/railroad/timetable-docking.md`, `domains/railroad/docking-rule-sets.md` |
| Cargo platform phase timers and cranes, power cut, "fully load" that never fills, docking after a save load and on a client | `domains/railroad/docking-phase-crane.md` |
| Driving a train through its timetable (stops, errors, held trains) | `domains/railroad/driving-timetable.md` |
| The game's route search, route graph and costs | `domains/railroad/route-search.md` |
| What the autopilot does with a route | `domains/railroad/route-autopilot.md` |
| The autopilot's speed limits, braking curve and ATC data (limiting a train from code) | `domains/railroad/autopilot-speed-atc.md` |
| Signals and track connections | `domains/railroad/signals.md` |
| How signals are placed and what the game checks (blocks, valid placement, exits) | `domains/railroad/signal-placement.md` |
| Hook targets in the railway signalling, holding a train at a signal with hooks | `domains/railroad/signal-hooks.md` |
| The native scheduler at path signals: reservation queue, priority, reordering it | `domains/railroad/scheduler.md` |
| Giving the autopilot a route of your own, hooking the route search | `domains/railroad/own-routes.md` |
| Routes of your own in use: parking, cutting, switching under a moving train, cost routes | `domains/railroad/own-routes-in-use.md` |
| Push-pull trains, two-way single-track lines | `domains/railroad/push-pull-lines.md` |
| The game's railway windows (station, signal, locomotive), adding a tab to the station window | `domains/railroad/ui-windows.md` |
| Inserting a railway layout from code without the build gun (tracks, switches, stations, signals, vehicles) | `domains/railroad/layouts-from-code.md` |
| Test layouts: popular track layouts to check, build lists and schematics (template: `domains/railroad/schematic-template.svg`) | `domains/railroad/test-layouts.md` |
| Railway facts about game classes: buildable delegates and a track cache, listing tracks, the track hologram, dismantling a station, a client's railroad subsystem, train warnings and icons | `domains/railroad/game-class-notes.md` |
| Pitfalls | below |

New findings of this domain go to `learned/railroad.md`.

## Pitfalls

- **[source]** Class names suggested by a chatbot, `AFGBuildableRailroadTrackConnection` and `AFGTrainHalt`, do not exist. The right ones are `UFGRailroadTrackConnectionComponent`, `AFGBuildableRailroadStation` and `AFGTrainStationIdentifier`. Always verify game class names in the headers.
- Solid-cargo belts and pipes keep running while a platform waits for its transfer condition and stand still in its 27 s load/unload phase (tested in game 513885 for belts, 502094 for pipes; see `domains/railroad/timetable-docking.md`, "Docking rules in practice").
- **A track hologram's free end takes its direction from where the player looks.** A track started on a free track end and ended on the floor (no end to snap to) gets its end tangent from the player's view, so a line of straight pieces built from code with the player looking down came out as a zigzag (seen on a screenshot; later pieces refused with `FGCDTrackTrunToSharp` "Railroad Track turns too sharply!"). Turning the player to look along the piece before each click (from behind its start, along its direction) made every piece straight and joined. Evidence: <scenario>, 8 pieces with the lengths of the description in the layout dump, no "too sharply". (2026-10-25, game 513885, SML 3.12.0)
- **[?] A freight wagon placed after a Buffer Stop at the end of its platform's track is refused** with `FGCDNotEnoughSpaceOnTrack` "Not enough space on track!", the locomotive on the station in front of it placed fine; in a hand-built copy of the same layout the wagon stands there with the Buffer Stop. Not checked yet: placing the train before the Buffer Stop. (2026-10-25, game 513885, SML 3.12.0)
