# Sessions

Read before issuing a starter prompt, naming a session, sending a message, or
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
adopts sessions numbers its own
after the highest adopted id, so an adopted session keeps its id. Learn your own address from the host's peer
listing at kickoff and after any takeover; it is what workers send to.

To the operator, always say `S<n>` with its subject. Never a bare address.

## Starter prompt

Issue one per planned session, only when that session can start: a blocked
session's prompt is written when its blocker has landed, so it carries the
landed state. Show it in one fenced block for pasting and save it as
`.afk/epics/<epic-id>/prompts/S<n>.md`.

Above the block, tell the operator the label and the model to open the session
with. Give a command for it only when the host's own help or documentation
confirmed that command in this session; an invented flag costs the operator a
failed launch.

```text
/afk <items>

Session: S<n> — <subject>
Label: <board-id>-<subject-slug>
Epic: <epic-id>, board at <absolute path>
Master: <master address>
Model: <label from the plan>
Scope: <item ids and titles, verbatim; for a stage of a split item, the stage's deliverable, criteria and exclusions as the operator confirmed them>. Nothing else.
Depends on: <landed items with their revisions, or none>
Shares files with: <sessions and the files, or none>
Policy: <merge policy, who gives the merge word, CI mode and constraints as the operator gave them>
Project gates: <each gate the board's policy lists, with its source; or none>
Master's suggestions: <advice that is the master's own, or none>
Protocol: this is a master-assigned session; follow that route of the afk driver.
```

The operator pasting this block is what supplies the worker's scope, so every
line in it reads as the operator's. Carry the operator's policy verbatim with
its source, a delegated merge word included; never add authority the operator
did not state, and leave an unset value out so the worker resolves its default.
Write the prompt in English; where the operator gave the policy in another
language, keep their words and put your English rendering beside it, labelled
as yours. `Project gates` carries the board's list with each source, so the
worker runs them before it reports or merges; it names checks and grants
nothing. Anything that is your own judgment — an order of work, a default, a
way to split the change — goes under `Master's suggestions` and nowhere else.
How many sessions may run at once is the master's concern and stays out.

## Messages

Every message leads with one self-contained line, because a recipient's
operator sees only that line until they expand it:

```text
[S<n> <subject>] <KIND>: <one sentence>
```

| Kind | Sent when |
| --- | --- |
| `ANSWER` | Relaying a [decision](decisions.md) or an answer a source settles. |
| `GO` | [Acceptance](acceptance.md) passed on a `READY` change whose merge word the operator delegated; names the verified revision. |
| `MERGED` | The owner merged a change the session left open; housekeeping can run. |
| `LANDED` | A change landed that touches files this session shares; names the revision and the files. |
| `REWORK` | [Acceptance](acceptance.md) failed; carries the failing evidence. |
| `RELEASE` | Acceptance passed; the session may post its closing line. |
| `STOP` | The operator paused or ended this session's work. |
| `STATUS` | Once, to a session that went idle without a report. |
| `MASTER` | A new master address and its board, after a takeover or an adoption; that board lists the session first, and the session adopts it only on the operator's word in its window. |

Reply to the address a message came from. When a send expects a response, use
the host's one-shot idle notice where it has one instead of asking again. Send
no acknowledgements; a worker's next report shows what it read.

A successful send is not a read. A delivery the host reports as held, refused
or expired goes under `## Needs operator` naming the window that needs
attention, and its row keeps the status it had before the send. Do not resend
a held message: the host delivers it once approved. Resend an expired or
refused one once, after the operator says the window is ready, or give it to the
operator to carry. Silence is never agreement and never completion.

## Transport

Peer messaging reaches only sessions on a host that has it. For any other
session the operator carries messages both ways: each side writes its message
as one fenced block led by the same first line. Record that transport in
`## Sessions` and say it in the plan, so the operator knows which reports
arrive by hand.

## A lost session

A session that leaves the peer listing, goes idle without a report and does not
answer one `STATUS`, or cannot be delivered to, is `lost`. Record what was last
known. Do not take over its run or its branch. Give the operator a resume
prompt for a fresh session carrying the same board id and scope; that session
resumes the run under the [continuity](../../afk/references/continuity.md)
rules and checks in with its new address.
