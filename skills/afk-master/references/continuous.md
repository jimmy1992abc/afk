# A continuous master

Read when a [pool](pool.md) is set up, at `/afk-master continue`, after each
compaction of a pool master, before you change one of its files, before a `go`
where the project has a guide, and at a pool master's wrap-up.

A pool master keeps going: the size and compaction steps of
[intake](planning.md#intake) do not apply, because its files, not its
conversation, hold the epic. It needs no handover: a compaction or a new window
goes on from two files.

## The files

```text
.afk/master/
  guide.md                 the operator's standing rules, one file for the project
  now.md                   the state of this epic
.afk/epics/<epic-id>/
  board.md                 the header fields and the paths of the other files
  log.md                   what is finished, and the source of every rule
```

Where another reference names a part of the board, it is here:

| Part of the board | Held by |
| --- | --- |
| The [header fields](board.md#file-shape) | `board.md`; nothing else stands there. Workers' prompts and the plugin's hooks read it. |
| `## Policy` | The guide, for what stands; `now.md`, for a reading or a setting that passes. |
| `## Items` | A live session's items in its row under `## Sessions`; every other open row under `## Queue`; a `done` row in the log. |
| `## Sessions`, `## Needs operator`, `## Due later` | `now.md`, open rows only; a closed session in the log. |
| `## Decisions` | The log. A line that rests on one cites its id. |

### The guide

- **Holds**, one line each with its decision id: the operator's standing
  rulings; what you may decide alone and what not; the
  [merge word](#the-merge-word); rules for hosts, tests, gates and project
  checks; how the operator wants to be written to; recipes and traps that cost
  time before.
- **Does not hold** a live change, a revision, a window, a date that passes, the
  story behind a rule, or a copy of a key under `## standing` in
  `.afk/config.md`: it points there.
- **Changes** only on the operator's word, or for a lesson that proved itself,
  labelled as yours. A new line replaces the line it changes, and the old one
  goes to the log.

### The state file

It opens with single-line `key: value` fields: `epic-id`; `master`, your name
and address; `window`, the key `pool.mjs key` prints; `updated`; the next
decision and session ids; `paused`; and the paths of helper scripts. The
compaction hook finds this window by `epic-id` and `window`. Then these
sections, each `- None` when empty:

| Section | Holds |
| --- | --- |
| `## Wakeups` | A table with the columns `When`, `What` and `Job`: the watcher, whose `When` is `standing`, and each wakeup with its UTC date and time, so it can be set again. |
| `## Pool` | [The pool table](pool.md#the-pool-table). |
| `## Sessions` | A table with the columns `Session`, `Window`, `Items`, `Run` and `State`, one row a live session. `State` opens with its [status](board.md#status) and names the revision, what it waits for with what ends the wait, and the UTC times it was last heard and last sent to. |
| `## Queue` | Every row not started or held, in order, each with its title, model tier, status and note. |
| `## Needs operator` | Each open question with its options and the recommended answer. |
| `## Due later` | What an accepted item still owes, with its date or event. |

It holds no finished row, no rule, no source and no history.

### The log

Append only: each decision with its source and the operator's words, each
finished session with its delivered revision, each replaced guide line, each
compaction with its time. Search it by id or by word; never load it whole.

## Writing them

- **Write first, then speak.** A compaction can come at any moment: the state
  file changes in the turn an event arrives, before you answer or act on it.
- **Rewrite, never append**, save to the log. A finished row leaves the state
  file in the turn it is accepted.
- **Limits:** 15 KB for the guide, 20 KB for a state file. Over its limit, trim
  the file before you take new work: what leaves goes to the log.
- **The files win over a summary.** Where a compaction summary differs from a
  file, the file holds until evidence corrects it.
- **A rule is absent only after a search of the log**: this epic's log and
  `archive/`, and the logs and boards of earlier epics.
- **Only masters write them.** Two at the same time share the guide: read it
  again before each write and change one line. The second keeps its own state
  file, `now-<epic-id>.md`.

Check the form after a larger change and at each step below that says so. The
helper reads only, and exits 1 when it names something to repair:

```text
node "<plugin-root>/skills/afk-master/pool.mjs" state
```

## The merge word

Once `.afk/master/guide.md` exists, one line in it holds the merge word for
every master of the project, one without a pool included:

```text
merge-word: in force — <who gave it and where>, YYYY-MM-DD HH:MM UTC — <what it covers, and what not>
```

It reads `withdrawn — <source and time>` once the operator took it back, and
`none` while nobody gave it. A grant for one master alone names that master and
is no other's.

- **Write a withdrawal or a narrowing there first**, whichever master hears it,
  with its source and UTC time. Then tell every live session it reaches.
- **Before each `go`**, run `pool.mjs state`. Give none unless it prints
  `merge word: in force` and the line covers this change. A missing or
  unreadable guide, or a line without its source and time, is no merge word:
  the operator is asked.
- **Another board that is still `active`** may belong to a master that does not
  know this line. Before each `go`, read its `## Policy` too: a later withdrawal
  or narrowing there binds you, so write it on the line.
- **An older board may hold a merge word of its own.** When the guide is made,
  read `## Policy` on every board under `.afk/epics/`; at each `continue`, on
  those whose `updated` is later than the line's time. The latest standing word
  by its UTC time, a withdrawal included, becomes the line. Where the times do
  not settle it, the line reads `none` until the operator says.

## After a compaction

The plugin's compaction hook names both files in this window. Read them whether
it spoke or not:

1. Read the guide and the state file whole.
2. Check against evidence what the summary lists as not yet in the state file,
   and each point where the two differ. Then write each into the row or section
   it belongs to. The summary itself is no source.
3. Run `pool.mjs state` and repair what it names. Check that the watcher and
   each wakeup still exist, and set again the one that does not.
4. Handle the [clear markers](pool.md#a-cleared-window), and read the peer
   listing once to reconcile the pool.
5. Record the compaction in the log, and go on.

## Starting with `continue`

`/afk-master continue` starts a master from the files, in a new window or a
cleared one, also after a master that ended without warning. The operator
typing it names this session the epic's master and its open rows the scope.
There is no intake and no prompt to write before.

1. Run the [kickoff](../SKILL.md#kickoff) checks. Take `now.md`; with more than
   one state file, the one whose epic the operator names after `continue`, asked
   once where none is named. With none, [split](#splitting-an-older-board) the
   board of the one `active` epic that keeps a pool; without one, say that there
   is nothing to go on from, and stop.
2. Where the peer listing shows the recorded `master` under another address than
   this window's, stop and ask the operator: two masters would drive one epic.
3. Read the guide and the state file whole, `## standing` in `.afk/config.md`
   again as [standing rulings](planning.md#standing-rulings) says, and the older
   boards for the [merge word](#the-merge-word).
4. Set `master` in `board.md` and in the state file to this session, and
   `window` to this window's key.
5. Arm the watcher and set each wakeup again; one whose time has passed is due
   now. Write the new jobs into `## Wakeups`.
6. Do steps 2 to 4 of [after a compaction](#after-a-compaction), reading "the
   summary" as whatever the files left open.
7. Where your address is not the one the live sessions report to, tell each in
   one line that this session is now the master, and how the merge word stands.
   A session that [asks the operator](worker.md#authority) first reports to you
   once they agree there.
8. Post the full list.

Where the board is `complete`, the operator had wrapped the epic up: open a new
epic directory with its own `board.md` and `log.md`, set `epic-id` to it, and set
the pool up again as [its setup](pool.md#setting-it-up) says. The numbering goes
on.

## Splitting an older board

Once for an epic whose `board.md` still holds every section, and for each older
board's standing rules when the guide is made:

1. Copy `board.md` whole to `archive/board-<YYYY-MM-DD>.md`.
2. Move each `## Policy` line to the guide or, where it passes, to the state
   file; each open row to the state file; everything else to the log. Leave in
   `board.md` its header fields and the paths of the other files.
3. Compare with a script: every `## Policy` line and every open row of the copy
   is in exactly one file. A line made shorter keeps its id, and its words go to
   the log.
4. Write the [merge word](#the-merge-word) line and run `pool.mjs state`.

## Items and follow-ups

- **An item the operator adds later** is planned as [planning](planning.md)
  says and queued without a second confirmation: state its tier and its place in
  the queue in one line. It starts when a window of its tier frees.
- **A `next` follow-up** joins the queue only on the operator's word, or under a
  standing approval to queue follow-ups in the guide.

## At the wrap-up

A continuous master ends only when the operator wraps up. Follow
[ending the epic](board.md#ending-the-epic) with these differences:

- Every open row stays in the state file. There is no handover prompt: the next
  master starts with `/afk-master continue`.
- Set `master` and `window` in the state file to `none`.
- The final post says, in place of the prompt, that every wakeup ended with this
  window and is set again at `/afk-master continue`, and names the earliest one.
