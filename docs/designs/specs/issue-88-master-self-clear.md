# A continuous master clears its own window

Issue #88, slice 4. A master that keeps its epic in two files still waited for
the host's compaction, which reads the whole old conversation once more to write
a summary, and then goes on with that summary and the files it re-attaches.

## What lives through a clear

Tried in sessions run the way the VS Code extension runs them.

| Thing | After `/clear` | Build |
| --- | --- | --- |
| Background command, scheduled wakeup | runs on and starts a turn with its own text | 2.1.327, 2.1.358 |
| Monitor, background subagent | the same | 2.1.358 |
| A `ScheduleWakeup` | still listed | 2.1.358 |
| A prompt the module submits after the clear | starts a turn | 2.1.327, 2.1.358 |
| `initialUserMessage` of a `SessionStart` hook | starts none | 2.1.358 |

So nothing has to be set again. But a wakeup that comes first starts a
conversation that does not know it is a master's.

## What it saves

Measured over 21 compactions of one master, in units of input tokens (cache
write 2, cache read 0.1, output 5):

| | Compaction | Clear |
| --- | --- | --- |
| Old conversation read, summary written | 0.07M (calculated) | none |
| First call after it | 0.14M, at 92k tokens | 0.09M, at 65k tokens |
| Later calls until the next one, about 100 | each reads 27k tokens more | |

That is about 0.4M of the 3.5M a cycle cost. Clearing at about 160k tokens
instead of compacting at 370k saves about a third by calculation; the curve is
flat between 130k and 220k, hence the floor of 150k.

## Contract

1. The master asks with `pool.mjs self-clear master` and ends its turn with one
   fixed line as its whole message.
2. The `Stop` hook compares the jobs the host lists with `## Wakeups`, both ways.
   It marks the ask as compared; a difference takes the ask back and tells the
   master. An ask without the mark clears nothing.
3. The window module has the checks run, says that the window clears in 20
   seconds, has them run once more, runs `/clear` and submits the prompt that
   starts the next turn.
4. The `SessionStart` hook names both files at a clear as after a compaction.

Without `master-self-clear` and its grant line no master's window clears itself,
and the hook says nothing after a clear. Two things do not depend on the key: a
master's own window leaves no marker in its own pool, and the module notes when
a message came and how large the conversation is.

## Why this shape

- **The hook and the prompt both name the files.** The prompt starts the turn;
  the hook reaches a turn that something else started first.
- **The master asks; the module does not watch for a quiet point.** Whether a
  worker still waits for a word is a judgment, so the master writes it down as
  `pending:` and the program checks the line, not the judgment.
- **`pending:` is a line of the state file, not a flag of the ask**, so it is
  true after a compaction as well.
- **A write after the last message is the test of a complete file.** The module
  notes when a message arrived; the file's time says when it was written.
- **What the module saw reaches the helper in a variable**, so a refusal comes
  while the master can still act on it. The checks after the turn get it again
  from the module.
- **The jobs are compared in the `Stop` hook**, the only event that lists them
  and can still tell the master.
- **Any later turn drops the ask.** A finished worker's window stays finished
  after a notice; a master's may not be quiet any more.
- **An open question does not block.** It would block for a whole night. Its
  options must be in the file, because a person may answer with a letter.
- **The post of the asking turn moves to the turn after the clear.** The best
  moment to ask, a session just accepted, is also one that owes the operator a
  post, and that post would stand in the window for 20 seconds. The master writes
  the news into the state file, where it stays until the operator writes again.

## Invariants

| Rule | Enforced by | Test |
| --- | --- | --- |
| Off without its key and grant; neither self-clear key stands for the other | `keyBlocker` | `lib/window-request.test.mjs` |
| Only the window an active epic's state file names | `masterOfWindow` | same |
| Never with a file out of form, a `pending:` that is not `none`, or an open question without `a.` and `b.` | `masterBlockers`, `openFindings` | same, `lib/master-files.test.mjs` |
| Never under 150k tokens, after an unwritten message, or within 30 minutes of a person's message or typed command; a host that does not say so counts as no | `factBlockers`, `hooks/afk-window.mjs` | `lib/window-request.test.mjs`, `hooks/fixtures/window-scenarios.mjs` |
| Never with a job the file does not name, or a wakeup whose job is gone, and never where they were not compared | `jobFindings`, the mark `decide` asks for | `lib/master-files.test.mjs`, `hooks/afk-master-jobs.test.mjs`, `lib/window-request.test.mjs` |
| No question or news stands in the last message of that turn | the fixed line as the whole message | `lib/window-request.test.mjs` |
| The next turn starts, and only after a master's own clear | `hooks/afk-window.mjs` | `hooks/fixtures/window-scenarios.mjs`, on both hosts |
| A turn that comes first knows the files | `hooks/afk-master-compact.mjs` | its test |
| The compaction side of that hook is unchanged | — | its earlier tests, unchanged |

## Limits

- That `pending: none` is true, that a question's options are whole, that the
  file holds everything the conversation knew, the news included, and that the
  master wrote nothing for the operator earlier in that turn is level 3.
- The 30 minutes start again when the process or the module does.
- The hook cannot tell who cleared. While the key is on, a `/clear` the operator
  typed does not end the master; the operator's guide says so.
- A question written without a question mark is not recognised as one.
- An answer a person gives in a host dialog is no message, so the 30 minutes do
  not count from it.
- The master's earlier posts leave the window; the host keeps them in its
  session history.
- Between the last check and the host's own start of `/clear` nothing can keep
  the window, as for a worker's.
- A state file with the window key of an ended process: see the
  [two files](issue-88-two-files.md#limits).
- Not tried in a terminal.
