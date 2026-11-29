# Master session

Issue #25 adds a coordinating role over the existing waterfall. One master
session owns a set of work items for a day or a cycle; each item runs in its
own worker session; the operator talks to the master only. Hosts now deliver
messages between independent sessions on one machine, which is what makes the
arrangement practical without the operator carrying every report by hand.

## Contract

| Requirement | Delivery |
| --- | --- |
| R1 Intake and progress | [Planning](../../../skills/afk-master/references/planning.md) records the item set and horizon. The [board](../../../skills/afk-master/references/board.md) gives every item one status; an unstarted item is `blocked` (naming its blocker) or `ready` (no session opened), never blank. |
| R2 One item per session | Sessions share items only when both related and small; every item belongs to exactly one session. |
| R3 Completion handshake | The worker reports `DONE`; the master [verifies](../../../skills/afk-master/references/acceptance.md) criteria, forge state, tests and housekeeping from their sources; `RELEASE` lets the worker post its closing line. |
| R4 Legible identity | A stable board id, a subject and an operator-applied label led by that id; the worker reports its real address at check-in and the board pairs the two. See [sessions](../../../skills/afk-master/references/sessions.md). |
| R5 Handover list | Late, oversized and unfinished items are `handover` rows, shown on every board post; a prompt starts the next master and names any session handed over in flight. See [handover](../../../skills/afk-master/references/handover.md). |
| R6 Session plan first | Session count, grouping, order and a model label per session, confirmed once before any prompt is issued. |
| R7 Starter prompts | One pasteable prompt per startable session, saved beside the board. |
| R8 Decision briefs | Question, reason, impact, options with consequences and a recommendation, verified first. See [decisions](../../../skills/afk-master/references/decisions.md). |
| R9 Visible board | The board is a file; it is posted last in a turn where a row, a status or the operator's to-do list changed and not otherwise; the master waits on messages instead of polling. |
| R10 Conduct | Results, not activity; what needs the operator first. |

The worker's half lives in one [route](../../../skills/afk-master/references/worker.md)
that the `afk` driver reads when its kickoff names a master.

## Investigation

Each finding names how it was established. "Observed" means exercised in the
authoring session; "contract" means read from the host's own tool definitions in
that session; "documented" means stated by host documentation and not exercised.

| Question | Finding | Basis |
| --- | --- | --- |
| How is an address assigned? | Working-directory name plus a short generated suffix, with a separate short ref for disambiguation. It carries nothing about the work. | Observed. |
| Can it be changed? | The operator can name a session at launch or rename it mid-session, and a named session answers to that name. No tool lets a session rename itself. | Launch flag observed in the CLI's help; the rest documented. |
| How does a message arrive? | It is queued and read at the receiver's next tool round, or starts a turn in an idle session. The receiver's operator sees only the first line until expanding it. | Contract. |
| What does a sender learn? | A successful send means delivery to the session, not a read. A session in a different permission mode can hold a message for its operator's approval and let it expire; a local sender is told when that happens. A one-shot idle notice is available for local sessions. | Contract. |
| Does a message carry authority? | No. It cannot answer a permission prompt, and asking a peer to do what was denied locally bypasses the operator's decision. | Contract and documented. |
| What about a host without peer messaging? | Nothing reaches it. | Follows from the above. |
| What reduces transcript noise? | Hosts offer a view that collapses tool calls into summary rows. Nothing lets a skill hide its own tool output. | Documented. |
| What keeps a view pinned? | Nothing a skill can rely on across hosts. A file open beside the conversation updates as it is written. | Observed for the file. |

Consequences for the design:

- **Identity cannot depend on the address.** A rename is the operator's action
  and may not happen, so the board id and subject are the identity and the
  address is a recorded attribute. The label is offered because, where applied,
  it makes the host's own session list readable too.
- **The first line of every message is the message.** It carries the board id,
  subject and kind.
- **Silence proves nothing.** Held, refused and expired deliveries are surfaced
  to the operator, and no status changes without evidence.
- **Peer messages are reports.** Authority stays with what the operator typed
  or pasted in each session.

## Assumptions

- That a renamed session is addressed by its new name is documented for the
  name and not exercised here. The design does not depend on it.
- Message delivery between two live sessions was not exercised: no second
  session was running during authoring. The protocol rests on the tool contract.
- The documented inbound-message setting and its interaction with hosts that
  cannot show an approval dialog were not exercised. The
  [operator guide](../../master-session.md) reports them as documented.

## Design choices

**A skill and a driver route, no helper.** Every rule here is level 3 workflow
doctrine: a session plans, tracks, relays and verifies because it follows the
text. A board parser would be level 2 — enforced when invoked — and each
invocation would add the tool output R9 exists to remove. It is deferred until
a real epic shows a defect that prose cannot hold.

**The worker protocol is a route of the driver, not a pasted block.** The
starter prompt stays short and carries only what differs per session. The
protocol has one copy, pinned by tests, and a worker on any host reads the same
file.

**The board is not a run.** Run claiming reads every `runs/*/ledger.md` and
stops on an overlapping live scope. A master whose scope is the union of its
workers' scopes would stop every one of them, so the board lives under
`epics/`.

**The board file is the state.** A chat copy scrolls away and does not survive
compaction. Writing the file first also gives the operator a view that stays
put.

**Event-driven posting.** The board is re-posted when a status changes, not on
a timer and not on every message. A timer would add turns with no news; posting
every turn buries the answer the operator asked for.

**Acceptance is the product owner's, not a second review.** The worker's
waterfall already runs internal and external reviews. The master checks what a
product owner can check from outside the session: criteria, forge state, the
suite on the delivered revision, and that nothing is left behind.

**Two reports, because merge policy varies.** Where the owner must review
before merge, a worker cannot reach a merged endpoint by itself. `READY` lets
the master verify and queue the change for the owner; `DONE` follows the merge
and housekeeping.

**A relayed decision answers only the question asked.** The operator's pasted
kickoff names the master as the channel, which is what lets a worker accept a
relayed answer. An unsolicited instruction that widens scope or authority is
returned as a question.

**`STOP` is the one unsolicited instruction a worker accepts.** It narrows what
the session may do, so honouring it cannot launder authority. Without it an
operator who wraps up has no way to park a running session through the master.

**Wrap-up never abandons a session in flight.** An epic is `complete` only when
every row is `done` or `handover`. A running session finishes under this
master, is handed to the next master by name, or is stopped — the operator
chooses once, so the next master never meets an `active` board it must stop on.

**Tiers before model names.** Model identifiers change faster than this text.
The master labels a tier by the nature of the work and names a model only from
what the operator stated or the host lists.

## Invariants

| Invariant | Stated in | Pinned by |
| --- | --- | --- |
| The master never implements and holds no authority | `SKILL.md` → Authority | `master-session-rules.test.mjs`: authority |
| Every item is in exactly one session | planning → Session plan | R2 |
| An unstarted item names why | board → Status | R1 |
| A status changes only on evidence | board → Keeping it current | delivery/lost |
| A session is released only from a verified `DONE` | acceptance | R3 |
| The closing line follows `RELEASE` only | worker → Finishing | R3 |
| A decision is never a bare choice | decisions → The brief | R8 |
| An undelivered answer leaves the row waiting | decisions → Relaying the answer | R8 |
| The epic completes only with every row `done` or `handover` | board → Ending the epic | claiming |
| A worker accepts only answers to what it asked | worker → Authority | worker contract |
| One epic has one master; the board is apart from runs | board → Claiming | claiming |
| Both sides use one message vocabulary | sessions, worker → Messages | vocabulary |

Every row is doctrine with a text check. The tests establish that the rule is
written and routed, not that a session follows it.

## Boundaries and deferrals

- The plugin cannot open a session. Hosts document ways to start a named
  background session and to pre-fill a prompt through a link; using either
  would make the master a launcher and is left for a later issue.
- No SessionStart notice for an unfinished epic. The resume hook reads runs
  only; a restarted master is pointed at its board by the operator.
- No board validator, no pinned panel, no published page.
- A worker without peer messaging reports through the operator. A shared inbox
  directory was considered and deferred: a restricted sandbox may not write the
  main working tree's `.afk/`.
- No new configuration keys and no change to run ledgers, collision rules,
  review roles or merge policy.

## Verification

Rule tests precede acceptance of the text and cover each requirement, the
shared message vocabulary, the authority boundaries and the driver route. The
skill registry, manifests, link check, skill lint, provenance scan and the full
native suite run on the final commit.

One fresh-reader dry run walked a synthetic five-item epic through twelve
events — check-ins, a question, a modified answer, a held delivery, a merge, a
passing and a failing acceptance, a late item and an early wrap-up. It produced
the intended plan, board, briefs and messages, and reported twenty gaps. Those
fixed in this delivery: a contradiction between wrap-up and completion, no way
to stop a session, policy and session details the board could not hold,
missing status transitions around answers and merges, a posting rule keyed on
status alone, an undefined operator to-do list, item-bound names that broke for
shared sessions, unmapped model tiers, invented launch commands, and
unspecified verification mechanics. Left for live validation, because prose
cannot settle them: whether a session actually reads every epic header before
claiming, creates the directory with a failing-if-present operation, writes
`checking` before verifying, and rereads a reference at each stage.

This delivery is not validated against a live multi-session epic. That
validation is the acceptance step named in the issue, and its findings belong
there before merge.
