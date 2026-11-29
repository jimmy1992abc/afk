# The board

The board is the epic's only state. Read before claiming, updating, posting or
reloading it. Read [environment](../../afk/references/environment.md) for the
shared `.afk/` location.

## Claiming the epic

The board lives at `.afk/epics/<epic-id>/board.md`, never under `runs/`: a
worker's collision check reads every run ledger, and the master is not a run.

1. Read every `.afk/epics/*/board.md` header first.
2. An `active` board whose `scope` or rows hold one of your items → stop and
   ask the operator, unless its row for that item is `handover`. Two masters
   would issue two plans for one item.
3. Take over an `active` board only when the operator names it and its master
   has stood down — gone from the peer listing, or stopped by the operator in
   its window — because a live master's write can land over yours. Reload it,
   overwrite `master` with your address, and reissue every
   [session block](sessions.md#starter-prompt): an update for each live
   session's window, since a session changes master only by a block the
   operator pastes there, and reissue the starter prompt of every `ready` row,
   which still names the old address. A merge word delegated to the
   previous master is not yours: mark it in `## Policy` as the previous
   master's, name the owner as giving the merge word in every block, and send
   no `GO` until the operator restates it to you and a block carrying it has
   reached the session.
4. Otherwise allocate `<epic-id>` as `<YYYY-MM-DD>-<slug>` — the UTC date and a
   slug of the operator's own words for the scope — and create the directory
   with an operation that fails if it exists; write the header as the next
   action. When the name is taken by a board step 2 did not stop on, add `-2`,
   then `-3`, until the creation succeeds. A `complete` board is history: never
   reopen it.
5. After writing the header and before issuing any prompt, read every other
   `active` header again, because two masters can claim at once. When one
   holds one of your items under step 2, stop and ask the operator: whichever
   master rescans second sees the other, so at most one proceeds alone.

## File shape

The header carries single-line `key: value` fields:

| Field | Content |
| --- | --- |
| `epic-id` | The directory name. |
| `scope` | The item set as the operator first gave it; later rows do not rewrite it. |
| `horizon` | `day` or `cycle`. |
| `state` | `active` until the epic ends, then `complete`. |
| `master` | The current master's address. |
| `updated` | UTC timestamp of the last write. |

A `day` epic ends at the operator's wrap-up. A `cycle` epic stays `active`
across master sessions and is taken over, never replanned.

Then these sections, in order, each `- None` when empty:

| Section | Holds |
| --- | --- |
| `## Policy` | What the operator stated, each with its source: merge policy, who gives the merge word, CI mode, constraints, hosts and models, how many sessions may run at once; and the project's own gates. An unset value is left out. |
| `## Items` | One row per item. |
| `## Sessions` | One row per session: board id, subject, label, address, run-id, worktree and branch, transport, scope as granted, latest block number, files shared with other sessions. |
| `## Needs operator` | What only the operator can do. |
| `## Decisions` | Each decision: id, session, question, outcome, source, time, and whether it still binds that session. |
| `## Due later` | What an accepted item still owes: the check, when or on what event it can be read, its source. |

`## Items` columns:

| Column | Content |
| --- | --- |
| Item | Tracker id, or `untracked` for a held proposal. Rows of a split item share the id. |
| Subject | A few words; the same words everywhere this item is named. |
| Session | Board id, then the address once the session checks in. `—` when none. |
| Model | The plan's label, as `planned → reported` when the session reports another. |
| Status | One value from the table below. |
| Note | Why it is in that status, in a clause. |

## Needs operator

One entry per thing only the operator can do: a session to open, a decision to
make, a change to review or merge, a window holding a delivery, a missing
prerequisite. Each names its session by board id and subject. Remove an entry
when evidence shows it resolved, not when it was asked.

## Status

| Status | Meaning | Note must name |
| --- | --- | --- |
| `blocked` | Not started; waits on another item. | The blocking item and its session. |
| `ready` | Not started; its prompt is issued and no session has checked in. | That a session must be opened for it. |
| `working` | Its session checked in. | The latest reported stage. |
| `decision` | Waits on the operator, or on an answer not yet delivered. | The decision id. |
| `review` | Verified ready; waits on the owner's review or merge. | The change to review. |
| `checking` | Completion reported; acceptance in progress. | What is being verified. |
| `rework` | Acceptance failed; returned to its session. | The failing evidence. |
| `done` | Accepted. | The delivered revision, and whether its session is released. |
| `lost` | Its session cannot be reached or stopped without a report. | What was last known. |
| `handover` | Held for the next master. | Why it is held. |

An item that has not started is `blocked` or `ready`, never blank: the operator
must be able to tell a dependency from a session nobody has opened. A row held
back only by the limit on how many sessions may run is `blocked` too, its note
naming the limit.

## Keeping it current

Write the file first, then speak. A chat copy is a view; after a resume or
compaction reload the file and never rebuild the board from the conversation.
Refresh `updated` on every write. A status changes only on evidence: a
check-in, a report, a verification result, an operator decision or a delivery
notice. Unknown stays unknown rather than becoming the hoped-for status. A
`PROGRESS` updates its row's note and is not relayed on its own.

Write the file in English; workers and the next master read it. Before each
write, reread the header: if `master` no longer names you, another master holds
the board — write nothing more and tell the operator.

## Posting the board

Post the whole `## Items` table, a one-line count by status, and the
`## Needs operator` list:

- when the plan is confirmed;
- at the end of any turn in which a row was added, a status changed or
  `## Needs operator` changed — once, however many reports that turn handled;
- when the operator asks.

Post it in the operator's language: translate notes and entries, and keep ids,
subjects, fields, statuses and message kinds as written, because the operator
matches them against the workers' windows. Put it last in the message so
nothing follows it. In a turn that only explains
something, with none of those changes, do not post it: a board repeated without
news trains the operator to skip it.

## Ending the epic

This section applies when the operator ends the epic or every row is finished.
A master that leaves before that — its context spent, its window closing — leaves the board `active`
for a takeover under [claiming](#claiming-the-epic) step 3 and emits no
handover prompt.

The epic is `complete` only when every row is `done` or `handover` and every
`RELEASE` was delivered or [discharged](sessions.md#messages); an undelivered
one stays under `## Needs operator` and keeps the epic `active`, because a
`complete` board is never reopened. A row the operator defers out of a live
session is a narrowing: send `STOP` naming the item and give the session an
update block. The row becomes `handover`, and no longer counts as held by that
session, once it reports that item's checkpoint. Every
row finished while `## Due later` still holds a check keeps the epic `active`
too: those checks travel on only when the operator wraps up and hands them on.
A check that falls due while the epic is `active` is verified then, as
[acceptance](acceptance.md) verifies a report, and its entry is removed with
the evidence; a failure is a new held row under [handover](handover.md).
When the operator wraps up with rows short of that:

- A `blocked` row never started, and a `ready` row the operator confirms no
  session was opened for, becomes `handover`; a `ready` row whose session may
  be running is in flight, because a check-in can be delayed or held.
- A row whose session is in flight needs the operator's choice, asked once for
  all such rows as a [decision](decisions.md): let the session finish under
  this master, which keeps the epic `active`; hand the live session to the next
  master; or stop it with `STOP` and hold the item once it reports its
  checkpoint. A handed-over or stopped row becomes `handover`, its note naming
  the session, its open change and the decisions that bind it.
- A `lost` row, or one whose session was sent a full `STOP` and has not reported,
  becomes `handover` on the operator's word, its note naming the session's
  board id, the last known run-id, branch and open change; it travels in the
  handover prompt as in flight.

Then follow [handover](handover.md). Whatever is under `## Due later` travels
in the handover prompt, because nobody else will read it when it falls due. The
final post is the handover prompt, anything still needing the operator, and the
final board. Set `state: complete` in the same write as the last row.
