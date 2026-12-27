# A continuous master goes on from two files

Issue #88, slices 2 and 3. A pool master read its whole board after each
compaction, although most of it was history, and a new window needed a written
handover that said the same once more.

## Contract

1. A pool master keeps `.afk/master/guide.md` (standing rules, 15 KB) and
   `.afk/master/now.md` (state, 20 KB). Finished rows and sources go to the
   epic's `log.md`; `board.md` keeps its header fields.
2. After a compaction, and at `/afk-master continue` in any window, the two
   files are enough. Nothing is written beforehand.
3. The merge word stands on one line of the guide, for every master of the
   project.
4. `pool.mjs state` reads both files and names what is out of form.
5. A hook names the files after a compaction, only in a master's window.

A sized epic without a pool keeps its board and its handover prompt. Not here: a
master that clears itself, and any write to `## standing`.

## Why this shape

- **The state file keeps the board's section names.** One table in
  `continuous.md` says which file holds each part, so the other references stay
  true for both kinds of master.
- **`board.md` stays, with its header.** Workers' prompts name it, and the clear
  hook, the Stop hook and the self-clear check read `state` and `master` there.
- **`epic-id` and `window` in the state file are the only link the code uses.**
  From an epic to its state file, and from a window to its master; nothing else
  names a path twice.
- **The merge word is one line with a fixed start**, so a helper can print it.
  Two lines, a line that goes on below, a missing file or a line without its
  source and time read as no merge word: a doubt costs a question, not a merge.
- **One hook file for both events.** `PreCompact` cannot have a file written: it
  can block a compaction or add to the summary's instructions. It does the
  second, so what arrived after the last write is listed and can be written down
  afterwards. It does not compare times: the conversation itself shows what came
  after the last write.
- **A worker accepts a new master without a choice only under the operator's
  standing `pool-prompt-binds`.** That key already lets a master's message bind
  in a pool window; the board and the peer listing then show which session that
  is.

## Invariants

| Rule | Enforced by | Test |
| --- | --- | --- |
| A withdrawn, doubled, missing, unreadable or unsourced merge word is not in force | `mergeWord` | `lib/master-files.test.mjs`, `skills/afk-master/pool.test.mjs` |
| No `go` without it | level 3, the reference | `scripts/master-session-rules.test.mjs` pins the text |
| `state` and the hook write nothing | they call no writer | `skills/afk-master/pool.test.mjs` and `hooks/afk-master-compact.test.mjs` compare the files |
| The hook speaks only in the window an active epic's state file names, and not for a subagent | `masterOfWindow`, `agent_id` | `hooks/afk-master-compact.test.mjs` |
| The hook never blocks a compaction | it always exits 0 | same |
| A finished pool window of a split epic can clear itself | `poolBlocker` | `lib/window-request.test.mjs` |
| The limits in the text and in the code agree | `GUIDE_LIMIT`, `STATE_LIMIT` | `scripts/master-session-rules.test.mjs` |

## Limits

- Writing the state file in the turn an event arrives is level 3. The hook makes
  a missed write visible after the compaction; it cannot prevent it.
- The window key is a process id. A later process with the same id in this
  repository, or other work in the master's window while its epic is still
  active, gets the hook's text too; the text says what to do then.
- `state` checks the form: a row that is wrong but complete passes.
- A master that runs an older version of the plugin does not know the guide's
  line. The reference has its board read before each `go` while it is `active` or
  was updated after the line; a withdrawal it did not write there is not seen.
- A master that hung while another took its epic over notices it only when it
  next looks at the state file. That look is level 3.
- `.afk/` is not in git, so the guide exists on one machine.
- Tried on Claude Code 2.1.327 and 2.1.358, not in a terminal; an automatic
  compaction only on 2.1.358.
