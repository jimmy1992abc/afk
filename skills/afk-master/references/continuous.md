# A continuous master

Read when a [pool](pool.md) is set up, at `/afk-master continue`, after each
compaction or clear of a pool master, before you change one of its files, before
a `go` where the project has a guide, and at a pool master's wrap-up.

A pool master keeps going: the size and compaction steps of
[intake](planning.md#intake) do not apply, because its files, not its
conversation, hold the epic. It needs no handover: a compaction, a clear or a
new window goes on from two files.

## The files

```text
.afk/master/
  guide.md                 the operator's standing rules, one file for the project
  now.md                   the state of this epic
.afk/epics/<epic-id>/
  board.md                 the header fields and the paths of the other files
  log.md                   what is finished, and the source of every rule
```

Never write a state file over one that still holds open rows of another epic:
they stand nowhere else.

Where another reference names a part of the board, it is here:

| Part of the board | Held by |
| --- | --- |
| The [header fields](board.md#file-shape) | `board.md`, with the absolute paths of the guide, the state file and the log, and nothing else. Workers' prompts and the plugin's hooks read it. |
| `## Policy` | The guide; what the operator said for this epic alone on a line that opens with `only <epic-id>:`. A reading goes to the state file's `readings` field. |
| `## Items` | A live session's items in its row under `## Sessions`; every other open row under `## Queue`; a `done` row in the log. |
| `## Sessions`, `## Needs operator`, `## Due later` | `now.md`, open rows only; a closed session in the log. |
| `## Decisions` | The log. A line that rests on one cites its id. |

### The guide

- **Holds**, one line each with its decision id and the epic that id is from:
  the operator's standing rulings; what the operator approved or set for one
  epic alone; what you may decide alone and what not; the
  [merge word](#the-merge-word); rules for hosts, tests, gates and project
  checks; how the operator wants to be written to; recipes and traps that cost
  time before.
- **Does not hold** a live change, a revision, a window, a date that passes, the
  story behind a rule, or a copy of a key under `## standing` in
  `.afk/config.md`: it points there.
- **Changes** only on the operator's word, or for a lesson that proved itself,
  labelled as yours. A new line replaces the line it changes, and the old one
  goes to the log. A line that opens with `only <epic-id>:` binds that epic
  alone and stands beside the standing line it narrows. It goes to the log when
  that epic ends. A narrowing of the merge word stands on the
  [merge-word line](#the-merge-word), never on an `only` line.

### The state file

It opens with single-line `key: value` fields: `epic-id`; `master`, your name
and address; `window`, exactly as `pool.mjs key` prints it; `updated`; `pending`,
each `go` given and not yet reported landed and each message of a worker that
waits for your word, with its session, else `none`; the next decision and session
ids; `paused`; `readings`, those of the kickoff, the
session limit and the economy mode with their time; and the paths of helper
scripts. The compaction hook finds this window by `epic-id` and `window`. A
question you passed on to the operator stands under `## Needs operator` and not
in `pending`. Then these sections, each `- None` when empty:

| Section | Holds |
| --- | --- |
| `## Wakeups` | A table with the columns `When`, `What` and `Job`: the watcher and a recurring self-wake, whose `When` opens with `standing` and names its interval, and each other wakeup with its UTC date and time, so it can be set again. |
| `## Pool` | [The pool table](pool.md#the-pool-table). |
| `## Sessions` | A table with the columns `Session`, `Window`, `Items`, `Run` and `State`: one row a session, from the prompt sent to it until its window is no longer `busy` with it. `Window` names its row under `## Pool`, or `outside` and the address for a session opened outside the pool. `Run` names the run-id, the worktree, the branch and the files shared with another session. `State` opens with its [status](board.md#status) and names the revision, what it waits for with what ends the wait, and the UTC times it was last heard and last sent to. |
| `## Queue` | Every row not started or held, in order, each with its title, model tier, status and note. |
| `## Needs operator` | Each open question with its options in full, each led by its letter (`a.`, `b.`), and the recommended answer; and the `news:` lines of [a clear](#a-clear-of-its-own). |
| `## Due later` | What an accepted item still owes, with its date or event. |

It holds no finished row, no rule, no source and no history.

### The log

Append only: each decision with its source and the operator's words, each
finished session with its delivered revision, each replaced guide line, each
compaction and each clear of this window with its time. Search it by id or by word; never load it whole.

## Writing them

- **Write first, then speak.** A compaction can come at any moment: the state
  file changes in the turn an event arrives, before you answer or act on it.
- **Rewrite, never append**, save to the log. A finished row leaves the state
  file in the turn it ends.
- **Limits:** 15 KB for the guide, 20 KB for a state file. Over its limit, trim
  the file before you take new work: what leaves goes to the log.
- **The files win over a summary.** Where a compaction summary differs from a
  file, the file holds until evidence corrects it.
- **A rule is absent only after a search of the log**: this epic's log and
  `archive/`, and the logs and boards of earlier epics.
- **Only masters write them.** Two at the same time share the guide: read it
  again before each write and change one line. The second keeps its own state
  file, `now-<epic-id>.md`.
- **A state file that names another session is no longer yours.** Look at its
  `master` and `window` before each write and each `go`: once another session
  stands there, write none of these files, give no `go`, and tell the operator.
  A withdrawal or a narrowing of the [merge word](#the-merge-word) that the
  operator gives you still goes on its line. Only
  [`continue`](#starting-with-continue) puts a new session there.

Check the form after a larger change and at each step below that says so. The
helper reads only, and exits 1 when it names something to repair. Repair it in
the guide and in your own state file, never in another master's:

```text
node "<plugin-root>/skills/afk-master/pool.mjs" state
```

## The merge word

Once `.afk/master/guide.md` exists, one line in it holds the merge word for
every master of the project, one without a pool included:

```text
merge-word: in force — <who gave it and where>, YYYY-MM-DD HH:MM UTC — <what it covers, and what not>
```

The whole word stands on that one line, however long, with an empty line, a list
item or a heading after it; no other line of the guide spells `merge-word:` or
`merge word:`. It reads `withdrawn — <source and time>` once the operator took it
back, and `none — <time>` while nobody gave it.

- **Write a withdrawal or a narrowing there first**, whichever master hears it,
  with its source and UTC time. Then tell every live session it reaches.
- **Before each `go`**, run `pool.mjs state`. Give none unless it prints
  `merge word: in force` and the line covers this change. A missing or
  unreadable guide, or a line without its source and time, is no merge word:
  the operator is asked.
- **Another board may belong to a master that does not know this line.** Before
  each `go`, read `## Policy` on each other board that is `active` or whose
  `updated` is later than the line's time: a later withdrawal or narrowing there
  binds you, so write it on the line.
- **A grant for one master alone** names that master's epic and is no other's.
  It ends with that master: at the `continue` of that epic, also in the same
  window, and when the epic ends, the line becomes `none`.
- **An older board may hold a merge word of its own.** When the guide is made,
  read `## Policy` on every board under `.afk/epics/`; at each `continue`, on
  those whose `updated` is later than the line's time. The latest standing word
  by its UTC time, a withdrawal included, becomes the line. Where the times do
  not settle it, the line reads `none` until the operator says.

## After a compaction

The plugin's compaction hook names both files in this window. Read them whether
it spoke or not. Where the epic keeps a pool and has no state file yet,
[split its board](#splitting-an-older-board) first.

1. Read the guide and the state file whole.
2. Check against evidence what the summary lists as not yet in the state file,
   and each point where the two differ. Then write each into the row or section
   it belongs to. The summary itself is no source.
3. Run `pool.mjs state` and repair what it names. Check that the watcher and
   each wakeup still exist, and set again the one that does not.
4. Handle the [clear markers](pool.md#a-cleared-window), and read the peer
   listing once to reconcile the pool.
5. Record the compaction in the log, and go on.

## A clear of its own

Where `master-self-clear` is [standing](planning.md#standing-rulings) and no
later word of the operator withdraws it, this window can clear itself at a quiet
point and go on from the two files. A compaction reads the whole old
conversation once more to write a summary these files make needless.

Ask when a session was just accepted or a change just landed and nothing else
waits, never in every turn, and never end a job, hurry a worker or put off a
message to reach a quiet point:

1. Answer each worker that waits for your word.
2. Write down what only this conversation knows. No summary follows a clear, so
   what is not written is lost:
   - each message, instruction, decision, approval, promise and session change
     that is in no file yet, in the file it belongs to: the guide, the log or
     the state file;
   - under `## Needs operator`, each question that is open to the operator, with
     its options in full, because the operator may answer with a letter to a
     window that no longer shows them;
   - there too, on a line that opens with `news:`, each piece of news this window
     gave the operator since they last wrote here, and what this turn's post
     would say: a finished session, a landed change, a change to look at;
   - each running background command, subagent and scheduled wakeup with its id
     under `Job` in `## Wakeups`, and no row whose job has ended;
   - `pending: none`, once it is true.

   The state file is the turn's last write: the ask is refused when a message
   arrived after it.
3. Run:

   ```text
   node "<plugin-root>/skills/afk-master/pool.mjs" self-clear master
   ```

4. Where it prints `asked`, end the turn with the line it prints as your whole
   message. It takes the place of the [post](board.md#posting-the-board) this
   turn owes, and nothing else in the turn is for the operator: it would be gone
   20 seconds later. Otherwise it names each thing in the way: the size of the
   conversation, a person who wrote here a short time ago, or something to
   repair. Repair what takes no more than a write, or go on and ask again at a
   later quiet point.

The window waits 20 seconds, and any message, notice or typed command in that
time keeps it. Where it stays after all, your next turn posts what this one owed,
whether or not a status changed. The window's address and model, its background commands, its
scheduled wakeups and the peer sessions stay as they are. That nothing waits for
your word, and that the options are whole, is level 3: the helper sees only that
the file says so.

## After a clear of its own

Nothing of the old conversation is left. The plugin's hook names both files, and
its message starts this turn; a wakeup or a session's message can come first. A
`/clear` the operator typed here goes the same way, unless they give the window
other work.

1. Read the guide and the state file whole, and [the skill](../SKILL.md) again,
   its kickoff and intake left out: the window and the epic are the same.
2. Run `pool.mjs state`. Read the peer listing once and compare it with
   `## Pool` and `## Sessions`. List the scheduled wakeups the host holds and
   compare them with `## Wakeups`. They and the background commands outlive a
   clear, and the ask compared both: set again only one that is gone, one whose
   time has passed is due now, and never start a second watcher beside the first.
3. Handle the [clear markers](pool.md#a-cleared-window).
4. Record the clear in the log.
5. Now do what the notice or message asks that started this turn, where it was
   not the plugin's own.
6. Post the [live work](board.md#posting-the-board), whether or not a status
   changed, with the session table where a session finished. It opens with one
   sentence: this window cleared itself and goes on. Below the list stand each
   `news:` line, each open question in one line with its options, as one already
   asked, everything else under `## Needs operator`, and all the operator's acts.
   A `news:` line leaves the state file once the operator has written here after
   it was posted. Send no worker a message about the clear.

## Starting with `continue`

`/afk-master continue` starts a master from the files, in a new window or a
cleared one, also after a master that ended without warning. The operator
typing it names this session the epic's master and its open rows the scope, each
in the status it has: a held or an `untracked` row still waits for the
operator's word. There is no intake and no prompt to write before.

1. Run the [kickoff](../SKILL.md#kickoff) checks. Take `now.md`; with more than
   one state file, the one whose epic the operator names after `continue`, asked
   once where none is named; with none, the board of the one `active` epic that
   keeps a pool. Without that either, say that there is nothing to go on from,
   and stop.
2. Where the peer listing shows the `master` recorded there under another address
   than this window's, change nothing, stop and ask the operator: two masters
   would drive one epic. Do the same where the listing cannot be read.
3. Where the epic has no state file, [split its board](#splitting-an-older-board).
   Where its board is `complete`, the operator had wrapped it up: open a new
   epic directory with its own `board.md` and `log.md`, set `epic-id` to it, set
   the pool up again as [its setup](pool.md#setting-it-up) says, let the
   numbering go on, and ask the operator once which held rows join the queue.
4. Read the guide and the state file whole, `## standing` in `.afk/config.md`
   again as [standing rulings](planning.md#standing-rulings) says, and the older
   boards for the [merge word](#the-merge-word).
5. Set `master` in `board.md` and in the state file to this session, and
   `window` to this window's key.
6. Set the watcher and each wakeup again where it no longer exists; one whose
   time has passed is due now. Write the new jobs into `## Wakeups`.
7. Do steps 3 and 4 of [after a compaction](#after-a-compaction).
8. Ask each live session in one line where it stands. Where it reports to
   another address than yours, say in that line that this session is now the
   master, and how the merge word stands. A session that
   [asks the operator](worker.md#authority) first reports to you once they agree
   there.
9. Post the full list, and bring each row up to date as its answer arrives.

## Splitting an older board

Once for an epic of yours that keeps a pool and whose `board.md` still holds
every section:

1. Copy `board.md` whole to a new file, `archive/board-<YYYY-MM-DD>.md`, adding
   `-2`, `-3` where the name is taken. Never write over a file in `archive/`:
   what it holds stands nowhere else.
2. Move each `## Policy` line to the guide, one for this epic alone as an `only`
   line, and each reading to the state file's `readings`; each open row to the
   state file; everything else to the log. Leave in `board.md` its header fields
   and the paths of the other files.
3. Compare with a script: every `## Policy` line and every open row of the copy
   is in exactly one file. A line made shorter keeps its id, and its words go to
   the log.
4. Write the [merge word](#the-merge-word) line and run `pool.mjs state`.

When the guide is made, copy into it the standing rules of the other boards
under `.afk/epics/`, and change nothing on those boards: another master may still
work from one.

## Items and follow-ups

- **An item the operator adds later** is planned as [planning](planning.md)
  says and queued without a second confirmation: state its tier and its place in
  the queue in one line. It starts when a window of its tier frees.
- **A task the operator gives in this window** — a release, a publish, a
  clean-up, a measurement — is such an item, however small, and never yours to
  do, your own [cleanup](board.md#cleanup) aside. What the operator confirms
  for it here reaches its session as a
  [relayed approval](sessions.md#relaying-an-approval); a prompt the host
  shows in that window stays the operator's.
- **A `next` follow-up** joins the queue only on the operator's word, or under a
  standing approval to queue follow-ups in the guide.

## At the wrap-up

A continuous master ends only when the operator wraps up. Follow
[ending the epic](board.md#ending-the-epic) with these differences:

- Every open row stays in the state file. There is no handover prompt: the next
  master starts with `/afk-master continue`.
- Move this epic's `only` lines from the guide to the log, and set the merge
  word to `none` where it was given to this master alone.
- Set `master` and `window` in the state file to `none`.
- The final post says, in place of the prompt, that every wakeup ended with this
  window and is set again at `/afk-master continue`, and names the earliest one.
