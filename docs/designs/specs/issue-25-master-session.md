# Master session

Issue #25 adds a coordinating role over the existing waterfall. One master
session owns a set of work items for a day or a cycle; each item runs in its
own worker session; the operator works through the master.

## Contract

| Requirement | Delivery |
| --- | --- |
| R1 Intake and progress | [Planning](../../../skills/afk-master/references/planning.md) records the item set and horizon. The [board](../../../skills/afk-master/references/board.md) gives every item one status; an unstarted item is `blocked` (naming its blocker) or `ready` (no session claimed it), never blank. |
| R2 One item per session | Sessions share items only when both related and small; every item belongs to exactly one session. |
| R3 Completion handshake | The worker's report shows the item `done`; the master [verifies](../../../skills/afk-master/references/acceptance.md) criteria, forge state, tests, gates and housekeeping from their sources and writes `accepted`; `## Close` lets the worker post its closing line. |
| R4 Legible identity | A session id, a subject and an operator-applied label led by that id; the report gives the session's address and the board pairs it with the subject. See [sessions](../../../skills/afk-master/references/sessions.md). |
| R5 Handover list | Late, oversized and unfinished items are `handover` rows, shown on every board post; a prompt starts the next master. See [handover](../../../skills/afk-master/references/handover.md). |
| R6 Session plan first | Session count, grouping, order and a model label per session, confirmed once before any prompt is issued. |
| R7 Starter prompts | One pasteable prompt per startable session, saved in the master's directory. |
| R8 Decision briefs | Question, reason, impact, options with consequences and a recommendation, verified first. See [decisions](../../../skills/afk-master/references/decisions.md). |
| R9 Visible board | The board is a file; it is posted last in a turn where a row, a status or the operator's to-do list changed and not otherwise; the master waits on nudges instead of polling. |
| R10 Conduct | Results, not activity; what needs the operator first. |
| R11 Delegated merge word | Where the operator delegated it, a verified `ready` gets a `go` naming the revision, and the worker merges that revision itself. The delegation names one master directory, so it ends at a takeover and does not reach the next master. |
| R12 Labelled judgment | The starter prompt and the orders each have one slot for the master's own advice; a worker treats it as a reviewer's proposal. |
| R13 The operator in a worker's window | A worker acts on what the operator says there and writes it under `## Decided here`; the master records it and tells the operator what was recorded. |
| R14 Shared files | Items that only share a large file run together; the plan records the files, each prompt names them, and `## Landed` tells the others what moved. |
| R15 Project gates and bound evidence | Intake records the project's own pre-landing checks; acceptance runs them, binds each review outcome to a revision, and runs the suite in a worktree at the delivered revision. |
| R16 Due later | What an accepted item still owes is a board section and a field of the handover prompt. |
| R17 A next master early | On the operator's word a next master takes rows no session holds while the epic is active; each row has one master. |
| R18 Stages | An item is split at a landed stage into one row a stage; a defect found after its session closed is a held row. |
| R19 Language | The master speaks the operator's language and writes English in every file a worker reads; it translates both ways, and the operator's own words travel verbatim beside its labelled rendering. See [worker](../../../skills/afk-master/references/worker.md). |
| R20 Merge when green | Under a policy that lets a worker merge, the worker runs the project gates, merges a green change with no blocker, and shows the item `done`; the master verifies the merged revision and lets the window close. A failure found then is repaired by a follow-up change. |

The worker's half lives in one [route](../../../skills/afk-master/references/worker.md)
that the `afk` driver reads when its kickoff names a master session.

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
| What about a host without peer messaging? | Nothing reaches it. It still reads and writes the shared `.afk/` directory. | Follows from the above; the driver already keeps run ledgers there. |
| What reduces transcript noise? | Hosts offer a view that collapses tool calls into summary rows. Nothing lets a skill hide its own tool output. | Documented. |
| What keeps a view pinned? | Nothing a skill can rely on across hosts. A file open beside the conversation updates as it is written. | Observed for the file. |
| Can a merge be pinned to a head? | The forge CLI in use takes an expected head for a merge and refuses when the change's head differs. | Observed in the CLI's help. |

Consequences for the design:

- **Identity cannot depend on the address.** A rename is the operator's action
  and may not happen, so the session id and subject are the identity and the
  address is only where a nudge is sent.
- **A message cannot carry state.** Delivery can be late, held, refused,
  repeated or addressed to the wrong session, and the sender learns little. So
  no rule depends on one arriving.
- **Silence proves nothing.** No status changes without evidence read from a
  file or the forge.
- **Authority stays with what the operator typed or pasted in each session.**

## Assumptions

- That a renamed session is addressed by its new name is documented for the
  name and not exercised here. The design does not depend on it.
- Message delivery between live sessions was seen in the hand-run cycle only
  with every session in one permission mode. A held, refused or expired
  delivery was never produced. The design treats every nudge as losable, so
  those paths cost time and nothing else.
- Every session of an epic can read and write the main working tree's `.afk/`.
  A worker already writes its run ledger there; a session that cannot write
  its report stops and says so.
- A directory creation that fails when the path exists is atomic on the
  filesystems in use. The driver's run claim already rests on this.
- The documented inbound-message setting and its interaction with hosts that
  cannot show an approval dialog were not exercised. The
  [operator guide](../../master-session.md) reports them as documented.

## Design choices

**State lives in files, and a message is only a nudge.** The first design was
a message protocol: sessions exchanged reports, answers and merge words, and
every rule depended on a message arriving once, in order, from the right
sender. Six independent review rounds found 53 gaps in it, and each repair
added a rule that interacted with every transition — takeover, handover,
resume, hand-carried delivery. The space did not close. The driver already
coordinates concurrent runs with no messages at all: each run claims a
directory, keeps its state in a ledger, and other runs read it. This design
uses the same model. Each side keeps one file that says what is true now, the
other side reads it, and a message says only "read your file". A lost, late,
repeated or misdirected message then changes no state, and the rules that
handled those cases have nothing left to handle.

**Every writer owns one directory, and creating it is the claim.** A master
writes only in `M<k>/`, a worker only in `S<n>/`, and each is created with an
operation that fails if the path exists. One sentence covers who may write
what. It also makes three races a matter for the filesystem instead of a
sentence: two sessions taking one session id, two sessions taking over one
epic, and a replaced master writing after its successor — whose writes now
land where nobody reads them.

**Files are current state, never a log.** A report holds the head the session
has now and what each item awaits now. A verdict names the revision it judged.
A reader therefore never sees a stale report or an out-of-order one, only an
older or newer whole, and a verdict for a head that has moved is void by
comparison rather than by bookkeeping. Each file carries a counter and a
closing line so a reader can tell a file caught mid-write, and each side
records the counter it last read of the other's, which is what a delivery
receipt was standing in for.

**A worker's anchor is the epic directory, not a master.** The starter prompt
names the directory and the session id. Whoever holds the highest `M`
directory writes the orders the worker reads, so a master change is invisible
to a worker and needs no announcement, adoption or replay.

**Authority enters a session only through its own window.** A worker's scope,
policy and merge word come from the prompt the operator pasted and from what
the operator says there. Orders can answer a question the worker asked, narrow
what it may do, judge its work and tell it a fact. They cannot widen anything,
because any session can write a file, and the path a worker reads proves only
which epic it belongs to. Where a change would widen a session, the master
gives the operator the words to say in that window. This costs the operator a
visit; it removes every rule about which master may say what.

**The merge word names one master directory.** The prompt records the
delegation as `master <epic-id>/M<k>`, with the epic because every epic has an
`M1`. A `go` counts only while that directory is the highest-numbered, lies in
its orders, and names the head the worker verified. A takeover creates a
higher directory, so every outstanding `go` dies at that instant without a
message, and the new master's `go` counts for nothing until the operator
restates the delegation in the worker's window. Requirement 11's "does not
pass to the next master" is then a comparison a worker makes, not only a
restraint a master exercises. A handover prompt carries scope and nothing
else, so the next master records no merge word from it. A delegation the
operator takes back is a narrowing: it goes under `## Stop` and removes every
`go` it gave.

**A worker's merge is pinned by the forge.** Several sessions landing side by
side move the base under each other. A base read before a merge can be stale
by the time it lands, and no sentence closes that window. So a worker merges
only with the forge's expected-head condition set to the verified head, into a
branch the forge protects against a change behind its base; then the tree that
lands is the tree that was verified. A merge queue builds its own candidate and
does not qualify. Without both, the change is left open for the owner. This
follows the repository's own rule that an invariant which matters belongs at a
control point outside the agent. The forge pins a change's head and not its
target branch, and offers no merge bound to a target. So the target is read
with the rules immediately before the merge and confirmed after it, and a
change retargeted in between is found, not prevented.

**A prompt is for a fresh window, and is never edited.** A prompt shown to the
operator can be pasted at any later time. To change or retire one nobody has
opened, the master claims that session's directory itself with a `withdrawn`
report and issues the work under a new id; the stale copy then finds the
session taken. The same claim tells a master whether a `ready` row has a
session, without asking the operator.

**A session claims its id before it claims a run.** A prompt that will be
refused — withdrawn, pasted twice, pasted after the epic ended — must leave
nothing behind. Claimed in the other order, the refused session's run stays
`active`, and the session that replaces it either stops on that run or resumes
it together with the refused prompt. For the same reason a session reads its
orders before any run, so an id the master retired starts nothing, and a
prompt takes up an existing run only through its `Continues` line: the
driver's resume by matching scope would otherwise hand a new session an old
run's grants.

**A session directory has one window for its whole life.** A master that
changes takes a new directory, and so does a worker. A lost session's work
goes to a new session id whose prompt names the run to take up and the session
that last held it; the old directory stays as history. An earlier draft let a
fresh window inherit a session directory when its prompt named the same run,
which is a change of writer with no claim: the same prompt pasted twice put two
windows on one run. With a new id, a second paste fails the directory claim. A
run goes on one prompt's `Continues` line at a time, and items that share a
run go to one session. The run to continue is read from the run ledgers,
because a report can lag them. Should two sessions take up one run all the
same, the later one holds it: a window that waited while it was replaced finds
the other session in its run's ledger and a full stop in its orders, and does
nothing. A draft that also had the new session check who had last held the run
produced a refusal with no exit whenever that record lagged, and was dropped
for this one rule. A fresh session that reaches a run from its ledger alone,
with no prompt, is never that session and writes nothing.

**A live session never changes epics, and unfinished work moves once.** An
early next master takes only rows no session ever worked. A row a session
worked carries a run, and a session's items share one; moved one at a time, at
different moments, to different masters, one run could reach two windows. So
unfinished runs leave only at the epic's end, in one handover prompt, and the
items of one run stay in one session. A row that blocks, waits on or shares
files with an unlanded row that stays does not move early either, because
nothing wakes one master when a change lands on another's board. Transferring
a live session was the source of the adoption, replay and cross-board
notification rules, and requirement 17 asks only that the next master can be
given rows and that a row has one master.

**A waiting session keeps no tick, so every wait is put where the operator
looks.** A tick re-reads a session's whole context to learn that nothing
changed, and a session can wait for hours. Without one, nothing wakes a
session when a nudge is lost, a check falls due or another epic lands a
change. So each such wait is written into the row's note or the operator's
list, and a waiting worker ends its turn by saying what it waits on and which
words wake it. A session without a tick also lets its heartbeat go stale, which
the driver reads as abandoned; that is why a fresh session reaching such a run
from its ledger alone writes nothing.

**A skill and a driver route, no helper.** Every rule here is level 3 workflow
doctrine: a session plans, tracks, relays and verifies because it follows the
text. A board parser would be level 2 — enforced when invoked — and each
invocation would add the tool output R9 exists to remove. It is deferred until
a real epic shows a defect that prose cannot hold.

**The worker protocol is a route of the driver, not a pasted block.** The
starter prompt stays short and carries only what differs per session. The
protocol has one copy, pinned by tests, and a worker on any host reads the same
file.

**The epic is not a run.** Run claiming reads every `runs/*/ledger.md` and
stops on an overlapping live scope. A master whose scope is the union of its
workers' scopes would stop every one of them, so epics live under `epics/`.

**Event-driven posting.** The board is re-posted when a status changes, not on
a timer and not on every message. A timer would add turns with no news; posting
every turn buries the answer the operator asked for.

**Acceptance is the product owner's, not a second review.** The worker's
waterfall already runs internal and external reviews. The master checks what a
product owner can check from outside the session: criteria, forge state, the
suite on the delivered revision, the project's gates, and that nothing is left
behind.

**Two endpoints, because merge policy varies.** Where the owner must review
before merge, a worker cannot reach a merged endpoint by itself. `ready` lets
the master verify and queue the change for the owner; `done` follows the merge
and housekeeping.

**A stop is the one order that needs no question.** It narrows what the
session may do, so honouring it cannot launder authority. Lifting it widens
again, so only the operator does that, in the session's window.

**Tiers before model names.** Model identifiers change faster than this text.
The master labels a tier by the nature of the work and names a model only from
what the operator stated or the host lists.

**One slot for the master's own advice.** The operator pastes the starter
prompt, so a worker reads every line as the operator's and records it so. A
default or a suggested split written among the policy lines becomes a decision
the operator never made. A named slot keeps the advice and removes the claim.

**The operator is not confined to one window.** Permission prompts, a label and
a direct question all happen in a worker's window. Treating the master as the
only channel leaves the board waiting on an answer already given, so the worker
writes it into its report and the master tells the operator what it recorded.

**Shared files do not serialise the epic.** Where most items touch the same few
large files, running them one after the other turns a day into a week. Only a
shared narrow region forces an order. The rest run together, and the cost moves
to one entry when a change lands and one base update by each session behind.

**The project's own gates belong to acceptance and to the worker.** A project
can require a check that neither its test command nor its forge runs. Nothing
in a report or a check reading shows such a check was skipped, so it is
collected at intake, run by the worker before it reports or merges, and run
again at acceptance. A review outcome is evidence only for the revision it
read.

**The suite runs at the delivered revision.** The master's checkout is rarely
at the revision under acceptance, and other sessions may share it. A temporary
detached worktree is the default, and a later `done` reuses a `ready`'s result
only when the two trees are identical.

**Acceptance does not end every obligation.** A check that can only be read
after a release, on a date or on an event outlives the session that owed it. It
is kept on the board and travels in the handover prompt, because the session
that knew about it is closed by then.

**A landed stage is a boundary.** A long item often suits one model for its
design and another for its build, and one session's context does not always
hold both. Splitting at a landed change gives each stage a row, a session and
an acceptance, and makes the earlier deliverable the brief for the later one.

**Workers share one language; the operator keeps their own.** Reports, orders,
the board and the next master read one another, so they are in English, and
the master is the one place translation happens. A translation is the master's
judgment, so where the operator's words carry authority they travel verbatim
beside the rendering, and where the two differ the operator's words decide.

## Invariants

| Invariant | Stated in | Pinned by (`master-session-rules.test.mjs`) |
| --- | --- | --- |
| The master never implements and holds no authority | `SKILL.md` → Authority | the master holds no authority |
| A message carries no state and is never acted on | `SKILL.md` → State lives in files; sessions → Nudges; worker → Authority | state lives in files |
| Every directory has one writer, and creating it is the claim | board → The epic directory; worker → Check in | every directory has one writer |
| A file caught mid-write is read again and never acted on | board → The epic directory; worker → The report | every directory has one writer |
| Both sides use one set of fields, sections, verdicts and states | sessions → Orders; worker → The report; board → File shape | both sides read one file vocabulary |
| Every item is in exactly one session | planning → Session plan | R2 |
| An unstarted item names why | board → Status | R1 |
| A status changes only on evidence | board → Keeping it current | R9 |
| A window is closed only after every item it holds is accepted or held at a checkpoint, and the worker's own items agree | acceptance → Outcome; worker → Finishing | R3 |
| A decision is never a bare choice | decisions → The brief | R8 |
| A row waits on an order until the report shows it read | sessions → Nudges; decisions → Relaying the answer | state lives in files; R8 |
| A wait no report will announce is shown to the operator | board → Keeping it current; sessions → Nudges; worker → The report | a wait nobody will announce |
| A `go` is written only under a recorded delegation to this master directory, for a verified revision | `SKILL.md` → Authority; acceptance | R11 |
| A `go` counts only from the master directory the grant names, while it is the highest, for the verified head | worker → Authority | R11 |
| A takeover carries no `go` and no delegation forward, and a delegation taken back removes every `go` | board → Taking over; sessions → Orders | R11 |
| A handover prompt carries scope only; its policy is confirmed again and its merge word is never recorded | `SKILL.md` → Authority; planning → Intake; handover | R11; R16 |
| A worker's merge lands only the verified tree | worker → Finishing | a merge lands only the tree that was verified |
| The plan says when the forge will not let a worker merge | planning → Intake | a merge lands only the tree that was verified |
| A session's scope, policy and merge word change only in its own window, or by the operator's answer to its own question | `SKILL.md` → Authority; sessions → Starter prompt; worker → Authority; decisions | authority enters a session only through its own window |
| A session claims its id and reads its orders before any run, and a refused prompt claims nothing | worker → Check in | a session claims its id before any run |
| A prompt takes up an existing run only through its `Continues` line | worker → Check in | a session claims its id before any run |
| A verdict names the head of an open change and the landed revision of a landed one | sessions → Orders; worker → The report, Finishing | acceptance reads the right revision; a merge lands only the tree that was verified |
| A stop binds when read, only the operator lifts it in that window, and a lifted one stays lifted | worker → Stopping; sessions → Orders | a stop binds when read |
| The master's advice is never recorded as the operator's | sessions → Starter prompt; worker → Authority | R12 |
| A decision given in a worker's window reaches the board with its time, and the later words decide | worker → Authority, The report; decisions; board → File shape | R13 |
| An answer carries the operator's words and the option as shown, and the worker checks it against its own | decisions → Relaying the answer; worker → Authority | an answer carries what was chosen |
| A session that shares files is told what landed | acceptance → Outcome; worker → Finishing | R14 |
| Every listed project gate runs on the delivered revision, and before any worker merge | acceptance → Verifying; worker → Finishing | R15; R20 |
| A review stands only for the head it read | acceptance → Verifying | R15 |
| A required check stands in for the suite only when it runs the suite on that revision | acceptance → Verifying | R15 |
| The suite never moves a shared checkout | acceptance → Verifying | R3 |
| Acceptance reads the merged head's checks for a merged change and the local record for local completion | acceptance → Verifying | acceptance reads the right revision |
| What an accepted item still owes is shown, verified or handed on | board → Posting the board, Ending the epic; handover | R16 |
| A row has one master at a time, a live session never changes epics, and no early move strands an unlanded dependency | handover; board → Claiming the epic | R17 |
| Two simultaneous claims leave at most one master per item | board → Claiming the epic | two masters never plan one item |
| A replaced master writes nothing anyone reads | board → Taking over, Keeping it current | two masters never plan one item |
| A prompt nobody opened is retired by claiming its session | sessions → Withdrawing a session; worker → Check in | a session that nobody opened is withdrawn |
| A session directory has one window for its whole life; a new window is a new session id | sessions → A lost or stopped session; worker → Check in | a lost session is continued only on the operator's word |
| One window drives a run: it goes on one `Continues` line at a time, the later session holds it, and a replaced window stops | sessions → A lost or stopped session; worker → Check in, The report; handover; planning | a lost session is continued only on the operator's word; a session claims its id before any run |
| A half-written orders file bars every step that cannot be undone | worker → The report | a session claims its id before any run |
| A worker keeps this route across a resume and across a new run for rework | worker → Check in, Finishing; driver route | a session claims its id; a worker run fits the driver |
| A session holding several items reports each, does not rotate between them, and ends its run at the last | worker → Finishing; acceptance → Outcome | a worker run fits the driver |
| A session starts only when none of its rows has an unlanded blocker and a slot is free, and a closing session frees its slot at once | sessions → Starter prompt; acceptance → Outcome | sessions start only when unblocked |
| The epic completes only with every session closed and every obligation verified or handed on | board → Ending the epic | an epic ends only with every session |
| Workers use English; the operator's words travel verbatim beside the master's rendering | `SKILL.md` → Conduct; worker → Language; decisions; sessions → Starter prompt | R19 |
| A stage's scope is its confirmed deliverable, for the planner and for acceptance | sessions → Starter prompt; planning; worker → Finishing; acceptance → Verifying | R18 |

Every row is doctrine with a text check. The tests establish that the rule is
written and routed, not that a session follows it.

## Review findings and where each went

The 53 findings of the six review rounds on the message design, by what the
file design does with each. "Gone" means the mechanism the finding needs no
longer exists, and its analogue with files is harmless. "Decided" means a
directory claim or the forge settles it. "Ruled" means a sentence in the text
handles it. The estimate before the rewrite was 27 gone, 8 decided and 18
ruled; read strictly, the result is 7, 6 and 40. What changed for the 40 is
what each rule depends on: one session reading one file or the forge, never a
message arriving once, in order, from the right sender.

| # | Finding | Disposition |
| --- | --- | --- |
| 1.1 | A worker took an unverified session as its master | Ruled: a worker binds to the epic directory; a takeover needs the operator's word to the taking session and a stood-down master, and leaves the merge word without a holder. |
| 1.2 | Local completion needed a forge revision | Ruled: acceptance → Verifying reads the local commit and the local-completion record. |
| 1.3 | Pre-merge checks sought on the landed revision | Ruled: acceptance → Verifying reads the checks of the head that was merged. |
| 1.4 | A session with two items closed its run after the first | Ruled: worker → Finishing reports each item and ends the run at the last. |
| 1.5 | A row with two blockers became ready after one | Ruled: a prompt is issued once no row of the session has an unlanded blocker. |
| 1.6 | A live worker's rows split across masters | Ruled: a live session never changes epics, and a row a session worked leaves only at the epic's end, with every other item of its run. |
| 1.7 | A blocker left behind by an early handover | Ruled: a row that blocks, waits on or shares files with an unlanded row that stays does not move early. |
| 1.8 | A sent release taken as a closable window | Ruled: the epic completes on a report that shows `closed` or the operator's confirmation. |
| 1.9 | No identity without peer messaging | Gone: a session is its epic, id and directory; a missing address loses only a nudge. |
| 1.10 | Overlap check not serialised with the claim | Ruled: each master writes its rows before it reads the others again, so at most one proceeds alone. |
| 1.11 | A blank test line left no command | Ruled: acceptance → Verifying uses the detected command or names the missing prerequisite. |
| 2.1 | An answer accepted from any sender | Ruled: an answer is read only from the session's own orders file, and no message is acted on. |
| 2.2 | A lint-only check stood in for the suite | Ruled: a required check counts only when it runs the test command on that revision. |
| 2.3 | A tie-break let two masters proceed | Ruled: as 1.10; there is no tie-break. |
| 2.4 | A dependent stranded on the other board | Ruled: as 1.7. |
| 2.5 | A report lost during a master transfer | Gone: a report is a file, and a new master reads every report in full. |
| 2.6 | A resumed worker reverted to its old master | Ruled: the ledger records the prompt and its epic; there is no master binding to lose. |
| 2.7 | An autonomous merge onto a moved base | Decided: the forge refuses a change behind its base and pins the head. |
| 2.8 | A stage session given the whole item | Ruled: the prompt's scope, the planner's contract and acceptance all carry the stage. |
| 2.9 | Rework sent to a completed run | Ruled: a `complete` run is not reopened; a new run references its evidence and records the route. |
| 2.10 | An epic completed with a release undelivered | Ruled: as 1.8; `## Close` stays in the orders file until read. |
| 2.11 | A handover of obligations alone had no intake | Ruled: the scope may be a handover prompt's due-later checks. |
| 3.1 | The verified base was not a precondition of the merge | Decided: as 2.7. |
| 3.2 | A review of an earlier commit accepted for a later one | Ruled: each role's outcome must cover the delivered head. |
| 3.3 | A resume without the kickoff lost the route | Ruled: the prompt is recorded in the run ledger, and the driver routes on it. |
| 3.4 | Jointly verified items in one serial queue | Ruled: grouped items must each be verifiable alone. |
| 3.5 | A replaced master overwrote its successor's board | Decided: each master writes only in its own directory. |
| 3.6 | An obligations-only epic completed at once | Ruled: a check under `## Due later` keeps the epic active and is listed for the operator. |
| 3.7 | A question lost during a master change | Gone: an open question stays in the report any master reads. |
| 3.8 | A running session handed over as unopened | Decided: a session claims its directory before any run, and a withdrawal is the same claim. |
| 3.9 | A landing reset a session that had already closed | Ruled: `## Landed` goes to live sessions that have not landed their own change. |
| 3.10 | A landing notice lost across an early handover | Ruled: as 1.7; within a board `## Landed` tells every sharing session. |
| 3.11 | No recovery for a refused release | Ruled: the close stands in the file, and the operator's words replace a nudge. |
| 4.1 | A takeover inherited the merge delegation | Ruled: a `go` counts only from the master directory the grant names while it is the highest; a takeover removes every `go` and writes the owner on its prompts. |
| 4.2 | Project gates skipped on a merge queue's candidate | Ruled: a branch that uses a merge queue does not qualify for a worker's merge. |
| 4.3 | A `go` sent to a worker that could not merge | Ruled: the report says whether it awaits a `go` or the owner. |
| 4.4 | Landing-dependent items in one session | Ruled: an item that needs another's landed change never shares its session. |
| 4.5 | A decision recorded from an unverified sender | Gone: it is read from that session's own report. |
| 4.6 | A completed board owned the epic id | Ruled: a spent name takes the next suffix. |
| 4.7 | An idle worker marked lost | Ruled: a session that only waits is not lost, and one nudge brings a new report. |
| 5.1 | A merge queue landed an unverified tree | Ruled: as 4.2. |
| 5.2 | A block from another epic accepted | Ruled: a session that holds a run applies no second prompt. |
| 5.3 | A carried message had no verifiable sender | Gone: nothing is carried. |
| 5.4 | An amended decision bounced as a new question | Ruled: an answer marked as the operator's amendment is taken as worded. |
| 5.5 | No session started when a slot opened | Ruled: a session whose close is set frees its slot, and the next prompt is issued in that turn. |
| 5.6 | A late check-in restored a replaced address | Gone: an address is only where a nudge is sent, read from the current report. |
| 5.7 | A superseded readiness report caused rework | Ruled: there is one current report, and a verdict names its revision. |
| 6.1 | A merge did not pin the approved head | Decided: the forge's expected-head condition. |
| 6.2 | Rework had no handler while a worker awaited a `go` | Ruled: a `rework` verdict applies at any time, for that item alone. |
| 6.3 | A gate added by a merged-in change not run before merge | Ruled: the worker also runs the gates the project's instruction file requires at that revision. |
| 6.4 | Any session could bind as the operator's worker | Decided: the session directory is claimed once. |
| 6.5 | Transport chosen by one side only | Gone: files need no transport. |
| 6.6 | An undelivered `done` after the run completed | Ruled: the report persists after its session, and a session whose every row is done is never lost. |

## Boundaries and deferrals

- The plugin cannot open a session. Hosts document ways to start a named
  background session and to pre-fill a prompt through a link; using either
  would make the master a launcher and is left for a later issue.
- Every session of an epic shares one `.afk/` directory on one machine. A
  session elsewhere is outside this design.
- No SessionStart notice for an unfinished epic. The resume hook reads runs
  only; a restarted master is pointed at its board by the operator.
- The resume hook is unchanged, so it still surfaces the run of a session that
  only waits. The worker route answers that with a question to the operator;
  teaching the hook about a waiting session is left for a later issue.
- No board validator, no pinned panel, no published page.
- A worker merges by itself only where the forge protects the target branch
  against a change behind its base and uses no merge queue. Elsewhere every
  change waits for the owner, whatever the merge policy, and the plan says so.
- No new configuration keys and no change to run ledgers, review roles or
  merge policy. The driver's collision check gains one case: a run that
  records a master-assigned session holds its scope whatever its heartbeat,
  because such a session waits without a tick. A run with no master session
  is read as before.

## Verification

Rule tests cover each requirement, the shared file vocabulary, the authority
boundaries, the directory claims and the driver route. The skill registry,
manifests, link check, skill lint, provenance scan and the full native suite
run on the final commit.

A hand-run cycle of several sessions, coordinated by a session without this
skill, confirmed the host's delivery behaviour and several choices: a board
file outlives a compacted conversation, a prompt issued before its session can
start goes stale, and authority restated by the operator does not travel with
a handover. It also produced requirements 11 to 18.

The file design was walked before any outside review as four passes: every
file with its writer, its readers and its fate when stale, missing or
mid-write; every piece of authority across a resume, a takeover and a
handover; every status with its entries and exits; and each of the 53 earlier
findings against the new text. That walk changed nine rules.

Three independent readers then took one lens each: the failure modes of the
file protocol, authority and merge safety, and a finding-by-finding regression
walk with requirement coverage and driver fit. They reported 4 findings that
could land an unauthorized change or put two windows on one run, 9 reachable
paths left undefined, and 12 wordings open to misreading; the regression walk
found 6 of the 53 still reachable and 1 new. Each is fixed in this delivery:

- a delegation named its master only as `M<k>`, which every epic has, so a
  handover prompt could pass it on;
- a delegation the operator took back left a written `go` standing;
- a refused prompt had already claimed a run, which then blocked or misled the
  session that replaced it;
- an item stopped out of a live session could hand that session's run to
  another epic;
- a new run claimed for rework did not carry the route;
- a wait that no report would announce — an unread order, a check due later, a
  landing on another board — showed nowhere the operator looked;
- an item the operator added in a worker's window had no row, so its window
  could be told to close;
- a decision given in both windows had no order, and the option relayed as the
  operator's decision was the master's paraphrase of it;
- a session that only waits keeps no tick, so its run looked abandoned to the
  resume hook.

Two readers then checked each fix and walked the changed rules again. Of the
23 findings they were given, 19 were closed and 4 partly; the fixes had opened
14 new paths, 2 of which could put two windows on one run. Most shared one
root:
a fresh window could inherit a session directory, which is a change of writer
with no claim. That rule is gone — a new window is always a new session id —
and the rest are fixed here: a restated delegation that the worker's own
orders rule refused, a half-written orders file that let a merge through, an
item added mid-run that was checked against no other run, a self-paused run
shown only as a note, and items matched across boards by a subject each master
words differently.

A third reading confirmed that no path merges an unverified tree or honours a
`go` the operator did not delegate, and found that two windows could still
reach one run in four ways, all where unfinished work moves between sessions
or epics. That surface is made smaller here instead of guarded: an early next
master takes only rows that never started, unfinished runs leave in one
prompt, the run to continue is read from the run ledgers, and a replaced
session's orders are rewritten as a full stop. One rule replaces the list of
events that needed a nudge: a session that stops making progress by itself
says so first.

A fourth reading found the merge and authority property sound again and eight
narrower gaps, six of them in the bookkeeping added around continuing a run.
That bookkeeping is removed for one conflict rule — the later session holds
the run and the earlier stops when it wakes — and a `Continues` line now says
plainly what it lifts and what does not carry over from an earlier window.
Across the four readings the counts were 25, 14, 11 and 8, and no finding of
the last reading has been read again by anyone but its author.

The independent gate then read the file design for the first time and
returned four findings, against 11, 11, 11, 7, 7 and 6 on the message design:
a prompt with no `Continues` line could adopt a stale run by matching scope; a
continuation prompt nobody opened could still start after its work was
reissued; a verdict on a squash-merged change named a revision the worker's
report did not hold; and the forge pins a head but not a target branch. Each
is fixed in this delivery, the last by stating what the forge cannot do.

Its second reading returned eight, of another kind: an operator pasting a
prompt into a window opened in another repository, a change retargeted
between acceptance and merge, a standalone run started on an item a waiting
session holds, a close order standing over work added after it, a gate from
one open change pushed to unrelated sessions, and three wordings. Each is
fixed here. The orders were then walked once more by what each must be bound
to — a revision, a target, a question, a time — and the entry points by what
an operator can paste where, which added three clauses: a master's window and
a worker's window refuse each other's prompts, and a change the owner already
merged is treated as merged.

Its third reading returned four: the merge a policy allows did not compare
the change's target with the one that was verified, although a `go` now did;
a silent session could be replaced while still mid-command; a board caught
mid-write did not count for the overlap check; and a dependent was released
when its blockers had landed, not when they had been accepted. Each is fixed
here. The retargeting finding came back in each of the three readings in a
narrower form, because each repair bound one merge path and not the class;
both paths now compare the live target with the verified one before a merge
and confirm it after.

Before a fourth reading the text was swept by the classes those findings fell
into: a read followed by a step that cannot be undone, a status released on
less than acceptance, liveness inferred from silence, a prompt pasted in the
wrong place, and a file that cannot be read whole. That added three clauses: a
row does not move early past a blocker that has landed but is not accepted, a
master refuses a handover prompt from another repository, and a takeover
rebuilds a file it cannot read instead of copying it.

The fourth reading returned four more: a landed change sent to a session whose
change targets another branch, an owner's merge accepted although the base had
moved under the reviewed head, a withdrawal half-recorded and then taken for a
live session, and a row for a whole issue that did not match a stage of it.
Each is fixed here. That reading's process timed out after it had written its
review, so the gate itself recorded an error and no verdict.

Four readings of this design returned 4, 8, 4 and 4 findings, against 11, 11,
11, 7, 7 and 6 for the message design. They no longer concern messages that
arrive late or from the wrong sender. They concern an operator's mistake, a
third party acting between two steps, and the edges where this route meets
the driver's own rules. A reading has not yet come back clean, and review
alone may not produce one for a protocol with no runtime.

This delivery is still not validated against a live epic run with the skill.
That validation is the acceptance step named in the issue, and its findings
belong there before merge.
