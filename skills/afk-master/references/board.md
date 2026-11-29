# The board

The board is the epic's only state. Read before claiming, updating, posting or
reloading it. Read [environment](../../afk/references/environment.md) for the
shared `.afk/` location.

## Claiming the epic

The board lives at `.afk/epics/<epic-id>/board.md`, never under `runs/`: a
worker's collision check reads every run ledger, and the master is not a run.

1. Read every `.afk/epics/*/board.md` header first.
2. An `active` board whose `scope` overlaps yours, or whose `master` address is
   still live in the host's peer listing → stop and ask the operator. Two
   masters would issue two plans for one item.
3. Take over an `active` board only when the operator names it. Reload it,
   overwrite `master` with your address,
   [announce the change](sessions.md#messages) to every live session, and
   reissue the starter prompt of every `ready` row, which still names the old
   address.
4. Otherwise allocate `<epic-id>` as `<YYYY-MM-DD>-<slug>` and create the
   directory with an operation that fails if it exists; write the header as the
   next action. A `complete` board is history: never reopen it.

## File shape

The header carries single-line `key: value` fields:

| Field | Content |
| --- | --- |
| `epic-id` | The directory name. |
| `scope` | The item set as the operator gave it. |
| `horizon` | `day` or `cycle`. |
| `state` | `active` until the epic ends, then `complete`. |
| `master` | The current master's address. |
| `updated` | UTC timestamp of the last write. |

Then one `## Items` table, one row per item:

| Column | Content |
| --- | --- |
| Item | Tracker id. |
| Subject | A few words; the same words everywhere this item is named. |
| Session | Board id, then the address once the session checks in. `—` when none. |
| Model | The plan's label; the model actually reported when it differs. |
| Status | One value from the table below. |
| Note | Why it is in that status, in a clause. |

Then `## Needs operator`, `## Decisions` and `## Handover`, each `- None` when
empty.

## Status

| Status | Meaning | Note must name |
| --- | --- | --- |
| `blocked` | Not started; waits on another item. | The blocking item and its session. |
| `ready` | Not started; its prompt is issued and no session has checked in. | That a session must be opened for it. |
| `working` | Its session checked in. | The latest reported stage. |
| `decision` | Waits on the operator. | The decision id. |
| `review` | Verified ready; waits on the owner's review or merge. | The change to review. |
| `checking` | Completion reported; acceptance in progress. | What is being verified. |
| `rework` | Acceptance failed; returned to its session. | The failing evidence. |
| `done` | Accepted; its session is released. | The delivered revision. |
| `lost` | Its session cannot be reached or stopped without a report. | What was last known. |
| `handover` | Held for the next master; no session. | Why it is held. |

An item that has not started is `blocked` or `ready`, never blank: the operator
must be able to tell a dependency from a session nobody has opened.

## Keeping it current

Write the file first, then speak. A chat copy is a view; after a resume or
compaction reload the file and never rebuild the board from the conversation.
Refresh `updated` on every write. A status changes only on evidence: a
check-in, a report, a verification result, an operator decision or a delivery
notice. Unknown stays unknown rather than becoming the hoped-for status.

## Posting the board

Post the whole `## Items` table, a one-line count by status, and the
`## Needs operator` list:

- when the plan is confirmed;
- at the end of any turn in which a status changed — once, however many
  reports that turn handled;
- when the operator asks.

Put it last in the message so nothing follows it. In a turn that only explains
something or briefs a decision, with no status change, do not post it: a board
repeated without news trains the operator to skip it.

## Ending the epic

When every row is `done` or `handover`, or the operator ends the epic, follow
[handover](handover.md), then set `state: complete` and post the final board.
A row still `working`, `checking`, `rework`, `decision`, `review` or `lost`
keeps the epic `active`.
