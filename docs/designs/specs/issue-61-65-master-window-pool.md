# Master session: a fixed window pool and a continuous master

Issues #61 to #65 come from running masters for days against one repository.
The operator wants a fixed set of worker windows, each kept on one model and
never closed, and one master window that keeps going across compactions. The
operator's only act in a worker's window is `/clear` once its session is
accepted; the master learns of the clear and starts the next backlog item
there. Everything else happens in the master's window, and what the master
shows the operator is short and in one place.

## Contract

| Issue | Delivery |
| --- | --- |
| #61 A fixed pool of worker windows | The operator opens the pool once, sized to the [session limit](../../../skills/afk-master/references/planning.md#session-limit), and gives the master a standing approval that a prompt it sends into a pool window binds there as if pasted. The board keeps a `## Pool` table. The master sends each starter prompt as a pointer message to a free window: the prompt file's path, the approval and a guard. A worker checks the pointer against the board before applying it. The close block becomes `You can close this window now, or type /clear to reuse it.` A master is handed over in its own window, so every address stays the same. See [pool](../../../skills/afk-master/references/pool.md). |
| #62 Stop self-wake when nothing is left; two probes a window | The master wakes on events. A recurring self-wake runs only where no watcher can, and only while a session is live or a row waits for a window. Without clear markers, a window gets at most two probes per wait, then one at the end of a quiet stretch or when the operator writes. A pool window's model is the routing key. |
| #63 A window waiting for `/clear` is a task-list row | A new status, `ready to clear`, shows a row whose prompt is saved for a window that still holds a finished session. The operator's acts in a window go in one fenced block at the end of a post, only when that set changed. `## Needs operator` never lists a window to clear. |
| #64 A `SessionStart(clear)` hook tells the master | [`hooks/afk-pool-clear.mjs`](../../../hooks/afk-pool-clear.mjs) writes one marker in each active epic that keeps a pool, naming the cleared window's key. A bundled watcher, [`pool.mjs`](../../../skills/afk-master/pool.mjs), exits when a marker appears and so wakes the master. |
| #65 Archive the board at each release | At each release of the host project, or past ~100 KB, finished rows, closed sessions and spent decisions move to `archive/board-<date>.md`, and the lists reset. Numbering continues. See [board](../../../skills/afk-master/references/board.md#archiving-the-board). |

## Design choices

**One mode beside the existing flow, not a replacement.** A pool needs
cross-session messages and the operator's standing approval. A host without
messaging, or an operator who declines the approval, keeps the existing flow:
a fresh window per session, a pasted prompt and the 4–6 PBI size. The two
modes share the board, the starter prompt, acceptance and the handover.

**A pool master is continuous.** The size cap and the stop at the first
compaction exist because a master's memory degrades. In a pool the board file
is the memory. The master writes down everything its next turn needs, reloads
it after each compaction, and reconciles the pool with the peer listing. It
hands over in its own window when a reload leaves a gap the board cannot close,
or when the operator asks. The [archive](../../../skills/afk-master/references/board.md#archiving-the-board)
keeps each reload cheap.

**Authority for a sent prompt.** A cleared window has no pasted prompt, so a
peer message would otherwise carry the scope. The operator's standing approval,
recorded with its source under the board's `## Policy`, is what lets the
pointer bind. Before applying it the worker checks four things:

- the file lies under that board's `prompts/` directory in this repository;
- the board is `active`;
- the board names the sender as its master;
- the board records the approval and lists this window in its pool.

Anything else is a report, as before. The guard (`holding <S#>`) keeps a window
that still holds an earlier session, finished or not, from starting a second
one in the same context.

**How the master learns of a clear.** A worker cannot clear itself: a message
or a scheduled prompt that says `/clear` arrives as plain text (#61, tested).
The peer listing keeps a window's name and ref across `/clear` and does not
reset its age, so it cannot show a clear. A plugin hook can:

- Claude Code runs `SessionStart` with source `clear` in the window that was
  cleared.
- The window's process survives the clear. `CLAUDE_PID`, which the host sets
  for its child processes, names that process. A Windows session in this
  repository showed `CLAUDE_PID` naming the `claude` process two levels above
  the tool shell.
- So the hook writes the window key `pid:<CLAUDE_PID>` into the marker.
- A worker reports the same key at check-in, read by the same function, so the
  master matches a marker to exactly one window.
- A marker with no key falls back to sending every window that waits for a
  clear its queued prompt. The guard turns that send into a probe.

**Waking without a timer.** The watcher runs as a background command that
exits when a marker appears, the pool directory goes, or it expires. A host
that wakes a session when such a command exits therefore delivers a clear
within seconds and spends nothing while it waits. A host without that reads
the markers at the start of each turn and at a self-wake, which runs only while
something is live or queued.

**Markers are written only where a pool exists.** The hook writes under
`.afk/epics/<epic-id>/pool/cleared/`. It does so only for an `active` board
whose epic directory has `pool/`, which the master creates at pool setup and
removes at wrap-up. A `/clear` in any other repository, or in one without a
pool, leaves nothing behind. Each marker is written to a dot-file and renamed,
so the watcher never reads a partial file.

## Enforcement levels

| Rule | Level | Where |
| --- | --- | --- |
| The hook writes a marker only on `clear`, only for an active pool, prints nothing and exits 0 | 2 | [`hooks/afk-pool-clear.mjs`](../../../hooks/afk-pool-clear.mjs), [tests](../../../hooks/afk-pool-clear.test.mjs) |
| The window key and the marker format are one implementation | 2 | [`lib/pool.mjs`](../../../lib/pool.mjs), [tests](../../../lib/pool.test.mjs) |
| The watcher exits with a distinct line for a marker, a closed pool or an expiry | 2 | [`skills/afk-master/pool.mjs`](../../../skills/afk-master/pool.mjs), [tests](../../../skills/afk-master/pool.test.mjs) |
| A sent prompt binds only under the recorded approval; the guard holds | 3 | [worker](../../../skills/afk-master/references/worker.md#check-in) |
| Placement by model, probes, self-wake, archive, handover in place | 3 | [pool](../../../skills/afk-master/references/pool.md), [board](../../../skills/afk-master/references/board.md), [handover](../../../skills/afk-master/references/handover.md) |

## Open on the host

- That `CLAUDE_PID` reaches hook processes in every Claude Code surface. Without
  it, a marker has no key and the keyless fallback applies; the master records
  whether markers carry keys after the first one.
- Whether a cross-session message queued before a `/clear` survives it. The
  master sends only after the clear, so nothing depends on it.
