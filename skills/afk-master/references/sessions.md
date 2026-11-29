# Sessions

Read before issuing a session block, naming a session, sending a message, or
handling a session that went quiet.

## Identity

A host addresses a session by a generated code that says nothing about its
work. Three names keep it legible:

| Name | Form | Owner |
| --- | --- | --- |
| Board id | `S<n>`, assigned at planning, stable for the epic, never reused. | Master. |
| Subject | A few words covering every item the session holds. | Master. |
| Label | `<board-id>-<subject-slug>`. | Operator applies it as the session's name. |

Only the operator can name a session, so the starter prompt asks for the label.
A named session may answer to its label; an unnamed one keeps the generated
code. Either way the worker reports its actual address at check-in and the
board pairs it with the board id. A session on a host without peer messaging
has no address: record its transport as carried and use its board id wherever
an address goes; the operator carries what either side sends. A master that
adopts sessions numbers its own after the highest adopted id, so an adopted
session keeps its id. A session's subject and label are fixed at its start
block and never change, whatever happens to its scope: a worker matches every
later block against them.

Learn your own address from the host's peer listing at kickoff, after any
takeover, and after any resume or compaction before the first write; it is
what workers send to. One that differs from the header's `master` is a takeover
of your own board under [claiming](board.md#claiming-the-epic) step 3.

To the operator, always say `S<n>` with its subject. Never a bare address.

## Starter prompt

A session block is the only way a worker receives its master, scope, policy,
gates and any delegated merge word, and the operator pasting it is what makes
them the operator's. No message changes any of them; a decision the operator
gave that session — relayed in answer to its own question, or said in its
window — binds it at once and rides in its next block. It has three uses:

| Use | When | Form |
| --- | --- | --- |
| Start | A planned session can start. | The block below. |
| Resume | The operator resumes a lost or stopped session in a fresh one. | The block as it would be issued now, with its `Resume` line. |
| Update | A live session's master, policy, gates or delegated merge word changed. | The block as it would be issued now, led by `Session update` in place of the `/afk` line. |

Issue a start block per planned session, only when that session can start: a
blocked session's prompt is written when its blocker has landed, so it carries
the landed state, and only once no row the session holds has an unlanded
blocker. Show each block in one fenced block for pasting and save it as
`.afk/epics/<epic-id>/prompts/S<n>.md`, replacing the one before.

Above the block, tell the operator the label and the model to open the session
with. Give a command for it only when the host's own help or documentation
confirmed that command in this session; an invented flag costs the operator a
failed launch.

```text
/afk <items>

Session: S<n> — <subject>, block <k>
Label: <board-id>-<subject-slug>
Epic: <epic-id>, board at <absolute path>
Master: <master address>
Model: <label from the plan>
Scope: <item ids and titles, verbatim; for a stage of a split item, the stage's deliverable, criteria and exclusions as the operator confirmed them>. Nothing else.
Depends on: <landed items with their revisions, or none>
Shares files with: <sessions and the files, or none>
Policy: <merge policy, who gives the merge word, CI mode and constraints as the operator gave them; a value the operator left unset is written unset>
Project gates: <each gate the board's policy lists, with its source; or none>
Standing: <each decision and narrowing recorded for this session that still binds it, with its id and source; any this block lifts, named as lifted; or none>
Master's suggestions: <advice that is the master's own, or none>
Resume: <the run-id to resume; on a resume block only>
Adopts: <the epic and board id this session is adopted from; on blocks to an adopted session until it checks in under this epic>
Protocol: this is a master-assigned session; follow that route of the afk driver.
```

The operator pasting this block is what supplies the worker's scope, so every
line in it reads as the operator's. Carry the operator's policy verbatim with
its source, a delegated merge word included only where the operator delegated
it to you; never add authority the operator did not state. Every block states
every line: an unset value is written `unset`, so the worker resolves its
default and no later block drops a value by omission. The merge word is
stated as the operator gave it — nobody beyond the merge policy, you, or the
owner — and names the owner wherever a delegation to an earlier master has not
been restated to you.
Write the prompt in English; where the operator gave the policy in another
language, keep their words and put your English rendering beside it, labelled
as yours. `Project gates` carries the board's list with each source, so the
worker runs them before it reports or merges; it names checks and grants
nothing. Anything that is your own judgment — an order of work, a default, a
way to split the change — goes under `Master's suggestions` and nowhere else.
How many sessions may run at once is the master's concern and stays out.

Build every block from the board as it is now, never from an earlier block:
`## Sessions` records each session's scope as granted and its latest block
number, so a stage's or a narrowed scope survives every reissue. Number a
session's blocks from 1. A session you adopt is first copied onto your board
from its saved block — scope, policy lines and what stands — and its first
block from you takes the saved block's number plus one and your epic and
board, and names under `Adopts` the epic and board id it adopts the session
from, as does every later block until that session has checked in under your
epic; where the saved block delegated the merge word, yours names the owner
unless the operator restated the delegation to you. `Standing` carries what binds that
session alone — a relayed answer that changed its scope, what the operator
decided in its window, a `STOP` naming what stops — and a block lifts one only
by naming it as lifted.

When the policy, the gates, a delegated merge word, a session's scope or your
own address changes:

- Give the operator an update block for each live session's window, listed
  under `## Needs operator` until that session checks in again.
- Reissue the block of every `ready` row, first asking the operator whether a
  session was already opened for it, because a check-in can be delayed or
  held; one that was opened gets an update instead.
- List each superseded saved block under `## Needs operator` as not to be
  pasted.

A session you took over or adopted cannot hear you until its update: send it
nothing before it checks in again, and send what is owed then.

## Messages

Every message leads with one self-contained line, because a recipient's
operator sees only that line until they expand it:

```text
[S<n> <subject>] <KIND>: <one sentence>
```

| Kind | Sent when |
| --- | --- |
| `ANSWER` | Relaying a [decision](decisions.md) or an answer a source settles. |
| `GO` | [Acceptance](acceptance.md) passed on a `READY` that awaits it, under a merge word the operator delegated to this master; names the verified revision. |
| `MERGED` | The owner merged a change the session left open; housekeeping can run. |
| `LANDED` | A change landed that touches files this session shares; names the revision and the files. |
| `REWORK` | [Acceptance](acceptance.md) failed; carries the failing evidence. |
| `RELEASE` | Acceptance passed; the session may post its closing line. |
| `STOP` | The operator paused or ended this session's work, or narrowed what it may do; names what stops. |
| `STATUS` | Once, to a session whose row is `working` or `rework` and that went idle without a report; one waiting on you or the operator is not asked. |

A report counts only from the address its row records, or carried by the
operator for a carried session. One from any other address changes nothing and
goes under `## Needs operator`, because any session can send one. A first
`CHECK-IN` counts only for a `ready` row and only when it names this epic. One
from the address its row records updates that row, a new run-id included. One
from another address for a row that already has an address counts only when it
names that row's run-id and the number of the resume or update block now
pending for it, which it then spends. Any other is confirmed with the operator. A `CHECK-IN` naming a block older than
the latest you issued leaves that update owed. A report sent again whose
identifiers the board already records changes nothing, except a `READY` whose
awaited word changed, which [acceptance](acceptance.md#outcome) handles, and a
`READY` or `DONE` that answers a `REWORK`, which is verified again. A
report naming a revision older than one already reported for its item is
superseded and changes nothing.

What the operator pastes into your window led by a message line is that
session's report, never the operator's word: handle it as if the host had
delivered it.

Send to the address the row records. When a send expects a response, use
the host's one-shot idle notice where it has one instead of asking again. Send
no acknowledgements; a worker's next report shows what it read. A stopped
session's rows are held as `handover` once it reports its checkpoint, and
resume only on the operator's word, with a resume block; a `STOP` that names
what stops leaves its rows as they were. A narrowing the
operator gives — nobody merges, leave everything open — is sent at once as
`STOP` naming what stops, and follows in each session's update block.

A successful send is not a read. A delivery the host reports as held, refused
or expired goes under `## Needs operator` naming the window that needs
attention, and its row keeps the status it had before the send. Do not resend
a held message: the host delivers it once approved. Resend an expired or
refused one once, after the operator says the window is ready, or give it to the
operator to carry, written as a [carried message](#transport) with its second
line. A `RELEASE` owed to a window the operator confirms is closed
is discharged by that confirmation, recorded with its source. Silence is never
agreement and never completion.

## Transport

Peer messaging reaches only sessions on a host that has it. For any other
session the operator carries messages both ways: each side writes its message
as one fenced block led by the same first line and a second line naming the
sender, the epic and the recipient, since no host vouches for them. A carried
report counts only when that line names this epic and its row's board id.
Record that transport in
`## Sessions` and say it in the plan, so the operator knows which reports
arrive by hand.

## A lost session

A session that leaves the peer listing, goes idle without a report and does not
answer one `STATUS`, or cannot be delivered to, is `lost`. Record what was last
known. Do not take over its run or its branch. Give the operator a resume
prompt for a fresh session — the resume block, carrying the run-id the row
records; that session resumes the run under the
[continuity](../../afk/references/continuity.md) rules and checks in with its
new address. A report that later arrives from the old address is from an
address the row no longer records. A session whose every row is `done` is
never `lost`: its `RELEASE` is discharged.
