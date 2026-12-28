# Project hygiene: keeping the state document small and the methodology enforced

Part of the `satisfactory-modding` skill. For a mod worked on over many sessions or chats, each of which starts by reading a state document. Written after a long project where the methodology lived only as rules in a plan, not as a step that closes a session: the state document grew to about 400 KB (about 77% of it closed sessions' material, and every later session paid to read it), backlog items had a pass criterion only per session and the criterion was sometimes changed after a failing run, the list of popular layouts came from one source with no evidence table, and the same test world was rebuilt separately for each session. Markers: no marker = seen in practice, **[source]** = read from code or docs, **[?]** = uncertain. Replace the parts in `<...>` with your own.

## 1. The state document has a size budget

- The document every session reads in full at its start has a budget (about 100 KB). Closing a session includes a size check, and a session whose document is over budget archives before it closes.
- Archiving: move the entries of closed sessions to an archive file. The active file keeps one table row per session (a line with a link to the archive), the open backlog items each with the session that will check it, and the current state.
- Archiving moves text verbatim by byte or line ranges; a model does not summarise it. Check: the sorted lines of the original equal the sorted lines of active file plus archive, minus the lines added as pointers, and both files are valid UTF-8.
- `scripts/check-project-state.ps1 -StateFile <file>` reports the size against the budget and the open items that lack a pass criterion (section 2). `-OpenPattern <regex>` says what an open item looks like, and `-CriterionPattern <regex>` (default `Passes when:`) the criterion line, so a project that keeps its state document in another language gives its own word.

## 2. Every open backlog item says when it passes

Each open item has a line `Passes when:` with three parts: scenario and save, a log pattern or a number to meet, and the symptom that would show without the fix. The session that checks the item freezes this criterion before the run. Changing it after a run is allowed only with the reason written in that session's findings. A gate review compares the result with the criterion, not just with PASS; a FAIL is not accepted as "measurement evidence". Where possible the session that closes an item does not write its criterion (a sub-agent proposes it at the start, the session approves it).

## 3. Coverage of layouts needs evidence that stays current

- The list of popular layouts (tracks, flows, topologies) has at least two sources outside the project, and a table `layout → evidence (log file) → code it ran on → open items`.
- A row of the run register is stale until re-run when the change touches a packaged file its scenario depends on according to the project's map file, or any packaged file when the project has no map or the file is outside it (`references/test-discipline.md`, "The release gate") **[?]**; the table's "code it ran on" column is the register's build commit (`references/test-discipline.md`, "One run per piece of evidence"). The table is an input of the release gate (`references/testing.md`).
- "A popular layout is never out of scope" stays; being popular among players is the entry criterion and the user decides the list.

## 4. One map of saves, worlds and scenarios

Keep one source of truth: `save or test world → layouts → scenarios → sessions`. A session that plans a rebuild of a test world collects the needs of all later sessions that will use it, so one build list replaces several. Protection against scenarios coupling to each other: the base save is read-only, each scenario gets its own run, and the signalling state is dumped before a series.

## 5. Methodology changes get an independent arbiter

Before a change to the working method is adopted, a separate agent on a strong model gets a neutral brief ("check on the facts whether the project already has this and where the gaps are") without the author's verdict. In the case that produced this file the arbiter reversed part of the conclusions: what the author called "already existing" had real gaps, and an idea called good had a timing flaw. Calling one's own idea "already done" without reading the documents is an error.

## 6. Enforcing it

A rule that exists only in the plan is not enough. Three elements belong into a project from its start, not after dozens of sessions:
- **A line in the starting prompt of every session:** "Is the state document over its budget? Does every open item have `Passes when:`?"
- **The check script** above, run at the start and at the close of a session.
- **A step in the closing checklist and in the gate:** archive when over budget, criteria frozen and compared, evidence table refreshed, every run of the session has its row in the run register with a log path that exists, entries for `learned/` written and the folding chat told (`SKILL.md`, the inbox rule).

## 7. Pitfalls met in this work

- Bash `printf` turns `\a` in a Windows path (`kopie\archiwum` style, any path with a segment starting with `a`) into a BEL character. Text that holds paths goes into a file or a heredoc, not through `printf`.
- Mass edits of UTF-8 documents with non-ASCII text work on raw bytes (`sed`/`awk` with `LC_ALL=C`) or with an editor tool that keeps bytes; a Perl `:utf8` layer double-encodes the whole file.

## 8. Context size: hand over, never fork

A long context is read again on every call, so its size costs more than the choice of model: in measured chats the cache reads were most of the cost.

- **Check the context size** between tasks and after every finished run or review. From a size you set for yourself (the limits of the skill's owner are in `local/user.md`), start no new task, write a checkpoint (criteria with evidence, run table, open bugs, next step, files in progress; a local commit, no push) and compact or hand over.
- **A handover is a fresh session, never a fork.** A fork carries the whole conversation, so it starts at the same context size, pays the same cache reads and hits the same limit at once. The new session starts empty and gets only a short brief: the card, the checkpoint file and the results file with their paths, the exact next step. A fork is acceptable only while the context is still short and the task leans on it.
- **Right after a compact, a hook that reads the context size from the transcript may still report the size from before it.** Seen: a guard said 515k tokens on the first tool calls after the compact, while the host's own usage query said 137k. Check with the usage query (or the host's context display) before you stop the work a second time; after a few turns the hook's number is right again. Evidence: one session, two compacts, 2026-12-28.
