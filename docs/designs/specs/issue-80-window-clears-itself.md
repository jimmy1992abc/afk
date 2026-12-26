# A finished pool window clears itself; a waiting one compacts

Issue #80. A worker cannot type `/clear`, so a finished pool window waited for
the operator or carried its old conversation into the next item.

## Contract

1. The worker asks, in the turn that ends with its closing message:
   `pool.mjs self-clear S<n> --ledger … --worktree …`. The helper checks and
   writes one request file for this window.
2. After that turn the window module takes the file away, has the checks run
   again with the turn's answer, says that the window clears in 20 seconds,
   waits, has them run once more and runs `/clear`.
3. The clear hook writes its marker as after any clear, so the master hears of
   it as before. The worker told the master beforehand, so the master neither
   takes the marker for a lost session nor asks the operator for a `/clear` that
   would hit the next session there.

`self-compact` takes the same way with its own key and runs `/compact` with what
to keep. A clear is for the end of an item, because the next one needs nothing
of it; a compaction is for a wait inside a long item.

## Why this shape

- **The worker asks; the module does not guess.** A module that armed on the
  closing line alone would need the ledger and the worktrees from somewhere, and
  every session would pay for the search. Without a request it reads one path
  after each turn.
- **A request counts for one turn.** Nothing left over from an earlier turn, or
  from an earlier session of the process, can clear a window.
- **No copy for each session, no count of turns.** One module lives as long as
  the process and serves every session in it.
- **The environment variable is the sign that the module runs.** It names the
  request file, and its absence tells the worker at once that this host leaves
  the window as it is. The file's name holds the process id, so a session
  started from this one, which inherits the variable, is refused.
- **The checks run in Node.** The host gives a module no file system beyond
  single calls, and builds differ in which calls they have.

## What keeps a window

| Event in the 20 seconds | Clear | Compaction |
| --- | --- | --- |
| A message of a person or another session | kept | dropped |
| A typed command, an interrupted turn | kept | dropped |
| A background notice or a scheduled prompt | says so and waits again after that turn | dropped: what to keep is out of date |
| A turn whose origin the module did not see | kept | dropped |
| A draft in the input box | kept where the host shows it (a terminal) | dropped there |
| A check that no longer holds | kept | dropped |
| A check or a call that fails | kept | dropped |

The same holds for what arrives while the first check runs, before the wait. The
window says once why it is kept. A dropped compaction says nothing, unless a
check or a call failed: the session goes on as it would have.

A message a person sends while the closing turn still runs also keeps the
window. The master's leave to close, delivered into that turn, does not.

## Checks

| Rule | Enforced by | Test |
| --- | --- | --- |
| Off without the key and its grant | `standingKey` | `lib/window-request.test.mjs` |
| Never without a master, or outside the pool | `poolBlocker` | same |
| Never with an unwritten ledger, or work nobody handed over in a worktree the session named: a Handoff block counts only as `rotation` or `yield`, and only when it is as new as the heartbeat | `clearBlockers`, `deliberateYield` | same, on real repositories |
| Only after the exact closing message of that session | `decide` | same |
| The table above | `hooks/afk-window.mjs` | `hooks/fixtures/window-scenarios.mjs`, on a stand-in host and in the engine's kit |
| An older host is left as it is | the variable, and the module's `catch` | `hooks/afk-window.test.mjs`; tried on 2.1.120, 2.1.250 and 2.1.300 |

`deliberateYield` lives in `lib/resume/detect.mjs`, one of the files whose
digests `lib/direction/qualification.json` binds. The record names the new
digest and stays `pending`, so it approves no more than before.

## Limits

- A worker's word that nothing runs in the background is level 3; a clear ends
  such a run.
- Between the last check and the host's own start of `/clear` nothing can keep
  the window. Tried once: a message whose turn had begun by then was answered,
  and the clear ran after it.
- One conversation for each process, as the pool's window key assumes.
- Only the worktrees the session names are checked. A path that does not exist
  counts as removed; the helper prints it, so a mistyped one shows.
- Where the plugin's data folder lies on a network location, or cannot be used,
  each session prints one line that the window could not be checked, also with
  both keys unset.
- A withdrawal the operator gave for one board alone stands in prose, so the
  worker reads it, not the helper.
- Not tried in a terminal.
- The host can hold back the hooks modules of installed plugins with a rollout
  flag of its own. The variable is then absent, and the window stays as it is.
