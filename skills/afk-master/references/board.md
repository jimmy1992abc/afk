# The board

The board is the master's record of the epic. Read before claiming or taking
over an epic and before writing, posting or reloading its board. Read
[environment](../../afk/references/environment.md) for the shared `.afk/`
location.

## The epic directory

```text
.afk/epics/<epic-id>/
  M<k>/               one per master, numbered from 1
    board.md
    orders/S<n>.md    one per session
    prompts/S<n>.md
    verify/
    handover.md
  S<n>/               one per session
    report.md
```

Every directory has one writer, and creating it is the claim: create it with an
operation that fails if it exists, write its first file as the next action, and
never write into a directory another session created. Every session may read
all of them. The epic's master is the highest-numbered `M` directory, and the
current file of a kind is the one in the highest-numbered `M` directory that
holds it. Epics live apart from `runs/`: a worker's collision check reads every
run ledger, and the master is not a run.

Write each file whole and close it with an `end:` line that repeats its `rev`.
A reader that finds no `end:` line, or one that differs from the `rev`, reads
again: the file was mid-write. Where a second read finds the same, its writer
stopped mid-write: act on nothing in it and list it under `## Needs operator`.

## Claiming the epic

A session that holds a worker's run claims no epic and takes none over: it
says so, and changes nothing. So does one handed a prompt from another
repository: a handover prompt whose `History` path lies outside this
checkout's shared `.afk/` is refused.

1. Read the current board of every `.afk/epics/*/` first.
2. An `active` board that holds one of your items in a status other than
   `done` or `handover` → stop and ask the operator. Two masters would issue
   two plans for one item. Match an item by its tracker id, a stage of a split
   item by its id and stage, and an `untracked` one by its source; a row for
   the whole issue covers every stage of it. A board that cannot be read whole
   counts as holding your items until it can.
3. Allocate `<epic-id>` as `<YYYY-MM-DD>-<slug>` — the UTC date and a slug of
   the operator's own words for the scope. Create that directory, then `M1/`
   inside it, and write the board with a row for every item as the next
   action. When the name is taken, read what holds it: an `active` board with
   one of your items is step 2; anything else is a spent or unrelated name, so
   add `-2`, then `-3`, until the creation succeeds. A directory with no board
   yet is a claim being written: wait briefly, read again, and treat it as
   holding your items if it stays empty. A `complete` board is history: never
   reopen it.
4. After writing the board and before issuing any prompt, read every other
   `active` board again. One that holds one of your items under step 2 → stop
   and ask the operator. Each master writes its rows before it reads the
   others again, so of two that claim at once at most one proceeds alone. A
   master that then stands aside first sets every row `handover`, its note
   naming the other epic, and its board `complete`, so it holds nothing.

## Taking over

A master whose context is spent or whose window is closing leaves the board
`active` and emits no handover prompt. Take an `active` epic over only when the
operator names it to this session and its master has stood down — the operator
stopped it in its window, or that window is closed.

1. Create the next `M<k>/` in the epic directory. A failure means another
   session took over: stop and ask the operator.
2. Copy the previous master's board and orders files into it, then set
   `master` and `address` on the board and `master` on every orders file. A
   file that cannot be read whole is not copied: rebuild it from the reports
   and the files that can be read, and confirm it with the operator before
   any prompt or `go`.
3. Remove every `go` from the copied orders. A merge word delegated to the
   previous master is not yours: keep it under `## Policy` as that master's,
   write the owner on every prompt you issue, and for each live session whose
   prompt named that master list under `## Needs operator` that its changes
   wait for the owner unless the operator restates the delegation to you and
   says so in that session's window.
4. [Withdraw](sessions.md#withdrawing-a-session) every `ready` session whose
   prompt names the previous master, and issue its work under a new id.
5. Read every report in full and bring the board up to what they show before
   any other write.

A replaced master's writes land in its own directory, where nobody reads them.
It still stops: when an `M` directory is numbered above yours, write nothing
more and tell the operator.

## File shape

The header carries single-line `key: value` fields:

| Field | Content |
| --- | --- |
| `epic-id` | The epic directory's name. |
| `scope` | The item set as the operator first gave it; later rows do not rewrite it. |
| `horizon` | `day` or `cycle`. |
| `state` | `active` until the epic ends, then `complete`. |
| `master` | This master's directory, `M<k>`. |
| `address` | This master's peer address, or `none`; sessions send their nudges to it. |
| `rev` | A counter this master raises on every write. |
| `updated` | UTC timestamp of the last write. |

A `day` epic ends at the operator's wrap-up. A `cycle` epic stays `active`
across master sessions and is taken over, never replanned.

Then these sections, in order, each `- None` when empty:

| Section | Holds |
| --- | --- |
| `## Policy` | What the operator stated, each with its source: merge policy, who gives the merge word and, where it was delegated, the master directory it names as `<epic-id>/M<k>`, CI mode, constraints, hosts and models, how many sessions may run at once, whether the forge lets a worker merge; and the project's own gates. An unset value is left out. |
| `## Items` | One row per item. |
| `## Sessions` | One row per session: id, subject, label, scope as granted, files shared with other sessions, the `rev` of its report last handled, and the address that report gives. |
| `## Needs operator` | What only the operator can do. |
| `## Decisions` | Each decision: id, session and question id, question, outcome, source, time. |
| `## Due later` | What an accepted item still owes: the check, when or on what event it can be read, its source. |

A session's run, worktree and revisions are read from its report, never copied
here, so the board cannot disagree with them. An item a report's `## Items`
shows that no row holds — one the operator added in that window or by an
answer — gets a row held by that session, with that entry as its source. One
that another row already holds, with a session or without, goes under
`## Needs operator` instead.

`## Items` columns:

| Column | Content |
| --- | --- |
| Item | Tracker id, or `untracked` for a held proposal. Rows of a split item share the id. |
| Subject | A few words; the same words everywhere this item is named. |
| Session | Its session id, or `—` when none. |
| Model | The plan's label, as `planned → reported` when the report names another. |
| Status | One value from the table below. |
| Note | Why it is in that status, in a clause. |

## Needs operator

One entry per thing only the operator can do: a session to open, a decision to
make, a change to review or merge, words to say in a session's window, a
missing prerequisite. Each names its session by id and subject. Remove an entry
when evidence shows it resolved, not when it was asked.

## Status

| Status | Meaning | Note must name |
| --- | --- | --- |
| `blocked` | Not started; waits on another item or on the session limit. | The blocking item and its session, or the limit. |
| `ready` | Not started; its prompt is issued and no session has claimed it. | That a session must be opened for it. |
| `working` | Its session's report exists. | The stage the report shows. |
| `decision` | Waits on the operator, or on an answer its report does not yet show read. | The decision id. |
| `review` | Verified ready; waits on the owner's review or merge. | The change to review. |
| `checking` | Its report shows it ready or done; acceptance in progress. | What is being verified. |
| `rework` | Acceptance failed; the verdict is in its session's orders. | The failing evidence. |
| `done` | Accepted. | The delivered revision, and whether its session has closed. |
| `lost` | Its session is gone or silent with work unfinished. | What its report last showed. |
| `handover` | Held for the next master. | Why it is held. |

An item that has not started is `blocked` or `ready`, never blank: the operator
must be able to tell a dependency from a session nobody has opened.

## Keeping it current

Write the file first, then speak. A chat copy is a view; after a resume or
compaction reload the file and never rebuild the board from the conversation.
Raise `rev` and refresh `updated` on every write. Write the board in English;
workers and the next master read it.

At the start of every turn, before anything else:

1. List the epic directory. An `M` directory numbered above yours means you
   are replaced: write nothing more and tell the operator.
2. Read the header of every report in the epic directory, and handle each
   whose `rev` is above the one its `## Sessions` row records. A `ready`
   session whose report has appeared is claimed.

A nudge only prompts that reading, and a turn without one does it too, so a
lost nudge costs time and never state. Refresh `address` whenever the host's
peer listing gives this session another.

A row that waits on something no report will announce — a session reading an
order, a check that falls due later, a change the owner or another epic must
land — says so in its note or under `## Needs operator`, because nothing wakes
this session when the wait ends: the operator must be able to see it.

A status changes only on evidence: a report, a verification result, an
operator decision or a forge reading. Unknown stays unknown rather than
becoming the hoped-for status. A stage a report shows updates its row's note
and is not relayed on its own.

Write the board before the orders it implies, and nudge after both. After a
resume, write any order the board records and its orders file lacks.

## Posting the board

Post the whole `## Items` table, a one-line count by status, the
`## Needs operator` list and whatever stands under `## Due later`:

- when the plan is confirmed;
- at the end of any turn in which a row was added, a status changed or
  `## Needs operator` changed — once, however many reports that turn handled;
- when the operator asks.

Post it in the operator's language: translate notes and entries, and keep ids,
subjects, fields, statuses and verdicts as written, because the operator
matches them against the workers' windows. Put it last in the message so
nothing follows it. In a turn that only explains something, with none of those
changes, do not post it: a board repeated without news trains the operator to
skip it.

## Ending the epic

This section applies when the operator ends the epic or every row is finished.

The epic is `complete` only when every row is `done` or `handover`, every
session's report shows `closed` or `withdrawn` or the operator confirmed its
window is closed, and every check under `## Due later` is verified or handed
on. A `complete` board is never reopened, so each of those keeps it `active`:

- A check under `## Due later` that falls due while the epic is `active` is
  verified then, as [acceptance](acceptance.md) verifies a report, and its
  entry is removed with the evidence; a failure is a new held row under
  [handover](handover.md). A check not yet due travels on only when the
  operator wraps up and hands it on. Nothing wakes this session when a check
  falls due, so list each under `## Needs operator` with its date or event,
  and once only those checks keep the epic `active`, ask the operator to wrap
  up and hand them on.
- A row the operator defers out of a live session is a narrowing: write it
  under that session's `## Stop`, naming the item. The row becomes `handover`
  once the report shows that item `stopped` at a checkpoint, and the session's
  [`## Close`](acceptance.md#outcome) is set when no row it holds is left
  unfinished.

When the operator wraps up with rows short of that:

- A `blocked` row becomes `handover`. So does a `ready` row once its session is
  [withdrawn](sessions.md#withdrawing-a-session); where a session claimed it
  first, the row is in flight.
- A row whose session is in flight needs the operator's choice, asked once for
  all such rows as a [decision](decisions.md): let the session finish, which
  keeps this epic `active` under you or under a master that takes it over; or
  stop it, hold the item once its report shows the checkpoint, and set its
  `## Close`. A live session never moves to another epic.
- A `lost` row, or one whose session was stopped and whose report shows no
  checkpoint, becomes `handover` on the operator's word, its note naming what
  its report last showed.

Then follow [handover](handover.md). Whatever is under `## Due later` travels
in the handover prompt, because nobody else will read it when it falls due.
The final post is the handover prompt, anything still needing the operator,
and the final board. Set `state: complete` in the same write as the last row.
