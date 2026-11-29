# Master session

Issue #25 adds a coordinating role over the existing waterfall. One master
session owns a set of work items for a day or a cycle; each item runs in its
own worker session; the operator works through the master. Hosts now deliver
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
| R11 Delegated merge word | Where the operator delegated it, a verified `READY` gets a `GO` naming the revision, and the worker merges that revision itself. The delegation is recorded with its source, pasted in the starter prompt, and does not pass to the next master. See [acceptance](../../../skills/afk-master/references/acceptance.md). |
| R12 Labelled judgment | The starter prompt has one slot for the master's own advice; a worker treats it as a reviewer's proposal. |
| R13 The operator in a worker's window | A worker acts on what the operator says there and reports it as `DECIDED`; the master records it and tells the operator what was recorded. |
| R14 Shared files | Items that only share a large file run together; the plan records the files, each prompt names them, and `LANDED` tells the others what moved. |
| R15 Project gates and bound evidence | Intake records the project's own pre-landing checks; acceptance runs them, binds each review outcome to a revision, and runs the suite in a worktree at the delivered revision. |
| R16 Due later | What an accepted item still owes is a board section and a field of the handover prompt. |
| R17 A next master early | On the operator's word a next master takes rows while the epic is active; each row has one master. |
| R18 Stages | An item is split at a landed stage into one row a stage; a defect found after release is a held row. |
| R19 Language | The master speaks the operator's language and English with every worker; it translates both ways, and the operator's own words travel verbatim beside its labelled rendering. Workers use English throughout, closing line included. See [worker](../../../skills/afk-master/references/worker.md). |
| R20 Merge when green | Under a policy that lets a worker merge, the worker runs the project gates the starter prompt lists, merges a green change with no blocker, and reports `DONE`; the master verifies the merged revision and releases the session. A failure found then is repaired by a follow-up change. |

The worker's half lives in one [route](../../../skills/afk-master/references/worker.md)
that the `afk` driver reads when its kickoff names a master.

## Investigation

Each finding names how it was established. "Observed" means exercised in the
authoring session; "contract" means read from the host's own tool definitions in
that session; "documented" means stated by host documentation and not exercised;
"cycle" means seen in a hand-run cycle of several sessions on one machine, all
in one permission mode, coordinated by a session that did not have this skill.

| Question | Finding | Basis |
| --- | --- | --- |
| How is an address assigned? | Working-directory name plus a short generated suffix, with a separate short ref for disambiguation. It carries nothing about the work. | Observed. |
| Can it be changed? | The operator can name a session at launch or rename it mid-session, and a named session answers to that name. No tool lets a session rename itself. | Launch flag observed in the CLI's help; the rest documented. |
| How does a message arrive? | It is queued and read at the receiver's next tool round, or starts a turn in an idle session. The receiver's operator sees only the first line until expanding it. | Contract; cycle. |
| What does a sender learn? | A successful send means delivery to the session, not a read. A session in a different permission mode can hold a message for its operator's approval and let it expire; a local sender is told when that happens. A one-shot idle notice is available for local sessions. | Contract. Delivery and the not-yet-read result: cycle. Held, refused and expired: not exercised. |
| What does the peer listing show? | This session's own address, each live peer with whether it is busy, and no row for a session whose window was closed. A reply addressed by name reaches the sender. | Cycle. |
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
- Message delivery between live sessions was seen in the hand-run cycle only
  with every session in one permission mode. A held, refused or expired
  delivery was never produced; those paths rest on the tool contract.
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

**A delegated merge word, not a master's authority.** An operator who must
merge every change is the bottleneck the arrangement exists to remove. The
operator may delegate the merge word; the master then answers a verified
`READY` with `GO`. The worker's authority still comes from the kickoff the
operator pasted, which carries the delegation, so a `GO` without that line is
an unsolicited instruction. It names one revision because a change that moved
after verification is a different change.

**One slot for the master's own advice.** The operator pastes the starter
prompt, so a worker reads every line as the operator's and records it so. A
default or a suggested split written among the policy lines becomes a decision
the operator never made. A named slot keeps the advice and removes the claim.

**The operator is not confined to one window.** Permission prompts, a label and
a direct question all happen in a worker's window. Treating the master as the
only channel leaves the board waiting on an answer already given, so the worker
reports it and the master tells the operator what it recorded.

**Shared files do not serialise the epic.** Where most items touch the same few
large files, running them one after the other turns a day into a week. Only a
shared narrow region forces an order. The rest run together, and the cost moves
to one message when a change lands and one base update by each session behind.

**The project's own gates belong to acceptance.** A project can require a check
that neither its test command nor its forge runs. Nothing in the report or the
check reading shows such a check was skipped, so it is collected at intake and
run at acceptance. A review outcome is evidence only for the revision it read.

**The suite runs at the delivered revision.** The master's checkout is rarely
at the revision under acceptance, and other sessions may share it. A temporary
detached worktree is the default, and a later `DONE` reuses a `READY`'s result
only when the two trees are identical.

**Acceptance does not end every obligation.** A check that can only be read
after a release, on a date or on an event outlives the session that owed it. It
is kept on the board and travels in the handover prompt, because the session
that knew about it is closed by then.

**A row has one master, an epic may have two.** The operator may start the next
master before the epic ends. The transferred rows become `handover` on the
first board, which keeps two masters from planning one item while leaving the
rest of the epic where it is. An overlap is therefore judged by row, not by
whether another master is still live.

**A landed stage is a boundary.** A long item often suits one model for its
design and another for its build, and one session's context does not always
hold both. Splitting at a landed change gives each stage a row, a session and
an acceptance, and makes the earlier deliverable the brief for the later one.

**Workers share one language; the operator keeps their own.** Worker sessions,
their ledgers, the board and the next master read one another, so they use
English, and the master is the one place translation happens. A translation is
the master's judgment, so where the operator's words carry authority they
travel verbatim beside the rendering, and where the two differ the operator's
words decide.

**Merge when green moves the gates into the worker.** Under a policy that lets a
worker merge, the master's acceptance follows the landing, so a project gate
run only at acceptance would run after the change it guards. The starter prompt
carries the gates and the worker runs them before it merges; acceptance runs
them again on the merged revision, and a failure is repaired by a follow-up
change rather than a rewrite of what landed.

**One block carries everything the operator grants a session.** Any session
can send a message and write a board naming itself, so neither proves the
operator chose the sender. A worker therefore takes its master, scope, policy,
gates and any delegated merge word only from a session block the operator
pastes into its own window, and no message changes them. The same block starts
a session, resumes it and updates a live one, so a takeover, an adoption, a
policy change and a restated delegation are one mechanism rather than four, and
a message announcing a new master does not exist. A worker records the block in
its run ledger so a resume keeps it, acts on a master's message only from the
master the block names, and replays every unanswered report when a new block
arrives. A message the operator carries by hand is still its sender's. A master
that finds the board names another master stops writing it, so a takeover
leaves one writer.

**A block cannot weaken what it replaces by accident.** Because the latest
block is a session's whole grant, an omission would read as a reset. Every
block therefore states every line, is numbered so an older one is refused, is
applied only by the session it names, and carries under `Standing` what binds
that session alone — a relayed answer, a decision given in its window, a
narrowing — which only a block naming it as lifted removes. A report sent again
changes nothing the board already records, so the replay that follows a block
is safe.

**Acceptance reads the evidence each endpoint has.** A merged change is judged
by the checks its merge relied on, because a check that runs only on a change
never runs on the landed revision; local completion is judged by its local
record, because `remote-ci: off` takes no reading. A session holding several
items reports each, keeps its run open until the last, and is released once
every row it holds is accepted. Acceptance and release are distinct: a window
is closable once it shows the closing line, not when `RELEASE` was sent.

**Concurrency stays with the rows.** Two masters claiming at once re-read the
other boards before issuing prompts and stop on an overlap, because whichever
rescans second sees the other. An early handover moves a live session with all
its rows, because a session has one master, and moves an unlanded
dependency whole, because neither master hears of a landing on the other's
board. A worker that may merge takes in a moved base before it merges, because
the master's `LANDED` follows acceptance and can arrive too late.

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
| A `GO` is sent only under a recorded delegation, for a verified revision | `SKILL.md` → Authority; acceptance | R11 |
| A worker merges only the revision a `GO` names | worker → Finishing | R11 |
| The master's advice is never recorded as the operator's | sessions → Starter prompt; worker → Authority | R12 |
| A decision given in a worker's window reaches the board | worker → Authority; decisions | R13 |
| A session that shares files is told what landed | acceptance → Outcome | R14 |
| Every listed project gate runs on the delivered revision | acceptance → Verifying | R15 |
| The suite never moves a shared checkout | acceptance → Verifying | R3 |
| What an accepted item still owes is handed on | board, handover | R16 |
| A row has one master at a time | handover; board → Claiming | R17 |
| Workers use English; the operator's words travel verbatim beside the master's rendering | `SKILL.md` → Conduct; worker → Language; decisions; sessions → Starter prompt | R19 |
| A worker that may merge runs the project gates before it merges | worker → Finishing; sessions → Starter prompt; acceptance | R20 |
| A worker takes its master, policy, gates and merge word only from a block the operator pastes in its window | worker → Check in, Authority; sessions → Starter prompt; handover; board → Claiming | session block |
| A carried message is its sender's, never the operator's word | worker → Authority; sessions → Messages; `SKILL.md` → Authority | session block |
| A block is complete, numbered and addressed, and lifts a standing decision only by naming it | sessions → Starter prompt; worker → Check in, Authority; decisions | block integrity |
| A report sent again changes nothing the board already records | sessions → Messages | block integrity |
| An answer carries the chosen option's text, and a source-settled answer grants nothing | decisions; worker → Authority | answers |
| A stopped run resumes only on the operator's word; a run with a change left open stays active | worker → Stopping, Finishing | driver fit |
| A change with a deferred structural finding never merges on a `GO` | worker → Finishing; acceptance | driver fit |
| The epic ends with every session accounted for: lost, stopped, deferred or released | board → Ending the epic; sessions → Messages | epic end |
| Acceptance reads the merged head's checks for a merged change and the local record for local completion | acceptance → Verifying | endpoints |
| A session is released only once every row it holds is accepted, and its run stays open until its last item | acceptance → Outcome; worker → Finishing | several items |
| A row is ready only when none of its blockers is unlanded | acceptance → Outcome | several items |
| An early handover moves a live session whole and never splits an unlanded dependency | handover → A next master before the epic ends | early handover |
| Two simultaneous claims leave one master per item | board → Claiming | claim race |
| A worker acts on a master's message only from the master it reports to, and keeps that binding in its ledger | worker → Authority, Messages | master messages |
| A merge a worker performs takes in a moved base first, and goes only through a forge that refuses a change behind its base | worker → Finishing | master messages; merge and resume |
| A worker keeps its master across a resume without its kickoff | worker → Check in; driver route | merge and resume |
| A review stands only for the head it read | acceptance → Verifying | R15 |
| A required check stands in for the suite only when it runs the suite | acceptance → Verifying | evidence |
| The epic completes only after every release is delivered | board → Ending the epic | evidence |
| A stage's scope is its confirmed deliverable; a handover of obligations alone is a scope | sessions → Starter prompt; planning; `SKILL.md` → Authority; handover | scope |
| A replaced master writes nothing more to the board | board → Keeping it current | held row/replaced master |
| A row given to an early next master is not handed on again | handover → The handover prompt | held row/replaced master |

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

A hand-run cycle of several sessions, coordinated by a session without this
skill, was then compared with the text. It confirmed the host's delivery
behaviour and several choices already made: a board file outlives a compacted
conversation, a prompt issued before its session can start goes stale, and
authority restated by the operator does not travel with a handover. It also
showed what the first draft could not express, which this delivery adds:
merging on a delegated word, advice that was recorded as the operator's
decision, decisions given in a worker's window, parallel work on shared files,
a project gate that neither the suite nor the forge ran, obligations that
outlive acceptance, a next master started early, and an item built in stages
by different sessions. It also corrected where the suite is run.

A second fresh-reader dry run walked twelve events over the added routes: a
labelled suggestion, a review bound to an older revision, a go after the base
moved, a landing notice, a decision given in a worker's window, an obligation
due later, a changed basis, a next master started early, a late defect and an
epic ending with only something due later. It followed each route as intended
and reported fifteen gaps. Those fixed in this delivery: a split and a hold
that both claimed a large item, no standard for an unreviewed later commit, a
go left standing after its revision moved, a `READY` made stale by a landing,
a moved basis with no next step, a handover prompt that could not be written
for obligations alone, an early next master with no board of its own, and
board ids that collided on adoption. Left for live validation: whether a
worker reads an operator's ambiguous instruction as a deferral or a
cancellation, and how a defect reaches a master after its epic is `complete`.

A review of the third commit added requirements 19 and 20 and found three
defects, fixed in this delivery: a worker took any session that announced
itself as its master, and with it a delegated merge word; the epic-end handover prompt
re-listed rows already given to an early next master; and a replaced master
could keep writing the board.

An independent review of that delivery then found that a worker's check of a
new master rested on a board the sender writes; that acceptance could not
settle local completion or a merged change whose checks ran only on the change;
that a session holding several items would close its run after the first; that
a row with two blockers became ready after one; that an early handover could
split a live session or strand a blocker; that a release was taken as a
closable window; that a session without peer messaging had no identity; that
two masters claiming at once could both keep an item; and that a blank test
line left acceptance without a command. Each is fixed in this delivery.

A second independent round found the same three roots further out: a worker
acted on an `ANSWER` from any session, lost its adopted master on resume and
dropped a report sent during a transfer; a lint-only required check could
stand in for the suite, a merge-when-green worker could merge onto a moved
base, a complete run had no path for rework, and an epic could complete with a
release undelivered; the claim tie-break let both masters proceed, an early
handover could strand a dependent, a stage's scope was the whole item, and a
handover of obligations alone had no intake. Each is fixed in this delivery by
one rule per root rather than one patch per case.

A third round found the same roots at their edges, each fixed here: a merge
now goes only through a forge that refuses a change behind its base and is
otherwise left open; a review of an earlier commit never stands
for a later one; a worker records its master at check-in so a resume keeps the
route; grouped items must each pass the serial waterfall; a takeover waits for
the old master to stand down; an epic with checks still due stays active; an
unanswered question is replayed to a new master; a `ready` row may hide a
running session; `LANDED` reopens only an open change; an early handover keeps
sessions that share files together; and a refused release can be resent or
carried.

A fourth round found seven more, two of them introduced by the third round's
own repair. Patching finding by finding had stopped converging, so the whole
protocol was then walked as three tables — every message with its sender check
and its fate when late, held or duplicated; every status with its entries and
exits; every piece of authority across takeover, handover and resume — and
read by three independent reviewers on those lenses and on its fit with the
driver. That pass replaced the message that announced a new master with the
session block, and closed what it found: a carried message read as the
operator's word; an answer that travelled as an option letter; a source-settled
answer indistinguishable from a decision; a resume that lost its gates; a
policy change that reached neither a live session nor an issued prompt; a
merge policy and a delegated merge word that named two endpoints; a `GO` past
a deferred structural finding; a stop that a scheduled tick would undo; a run
closed at `READY` while work remained; sessions sharing one checkout; an
outstanding item with no report; a landing announced only after acceptance;
gates fixed at intake; a lost or closed session that kept an epic open; and a
cycle epic with two endings. The same reviewers then confirmed each closed and
read the session block itself, which added the block-integrity rules above: a
block that omitted a line, an older block pasted late, a block in the wrong
window, and a routine update that would have lifted a restriction given to one
session.

A fifth round found nothing in that core and seven narrower gaps, each fixed
here: a merge queue builds its own candidate, so only a forge that refuses a
stale change lets a worker merge; a block and a carried message are bound to
their epic; an operator's amendment is taken as worded; a session waiting only
on the session limit starts when a slot opens; a late check-in cannot restore
a replaced address; and a report for a superseded revision changes nothing.

This delivery is still not validated against a live epic run with the skill.
That validation is the acceptance step named in the issue, and its findings
belong there before merge.
