# Master session

Issue #25 adds a coordinating role over the existing waterfall. One master
session owns a set of work items for a day or a cycle; each item runs in its
own worker session; the operator works through the master.

## Contract

| Requirement | Delivery |
| --- | --- |
| R1 Intake and progress | [Planning](../../../skills/afk-master/references/planning.md) records the item set and horizon. The [board](../../../skills/afk-master/references/board.md) gives every item one status; an unstarted item is `blocked` (naming its blocker) or `ready` (no session checked in), never blank. |
| R2 One item per session | Sessions share items only when both related and small; every item belongs to exactly one session. |
| R3 Completion handshake | The worker reports the item done; the master [verifies](../../../skills/afk-master/references/acceptance.md) criteria, forge state, tests, gates and housekeeping from their sources and tells it `accepted`; the worker posts its closing line only once every item it holds is accepted. |
| R4 Legible identity | A session id, a subject and an operator-applied label led by that id; the worker reports its address at check-in and the board pairs it with the subject. See [sessions](../../../skills/afk-master/references/sessions.md). |
| R5 Handover list | Late, oversized and unfinished items are `handover` rows, shown on every board post; a prompt starts the next master. See [handover](../../../skills/afk-master/references/handover.md). |
| R6 Session plan first | Session count, grouping, order and a model label per session, confirmed once before any prompt is issued. |
| R7 Starter prompts | One pasteable prompt per startable session, saved beside the board. |
| R8 Decision briefs | Question, reason, impact, options with consequences and a recommendation, verified first. See [decisions](../../../skills/afk-master/references/decisions.md). |
| R9 Visible board | The board is a file; it is posted last in a turn where a row, a status or the operator's to-do list changed and not otherwise; the master waits on workers' messages instead of polling. A post holds the task list and the operator's decisions only ([#30](issue-28-30-master-operator-interaction.md)). |
| R10 Conduct | Results, not activity; what needs the operator first. |
| R11 Delegated merge word | Where the operator delegated it, a verified ready gets a `go` naming the revision, and the worker merges that head itself. The delegation is to one master and does not pass to the next. |
| R12 Labelled judgment | The starter prompt has one slot for the master's own advice; a worker treats it as a reviewer's proposal. |
| R13 The operator in a worker's window | A worker acts on what the operator says there and reports the operator's words; the master records them and tells the operator what was recorded. |
| R14 Shared files | Items that only share a large file run together; the plan records the files, each prompt names them, and the master tells the others what landed. |
| R15 Project gates and bound evidence | Intake records the project's own pre-landing checks; acceptance runs them, binds each review outcome to the head it read, and runs the suite in a temporary detached worktree at the delivered revision. |
| R16 Due later | What an accepted item still owes is a board section and a field of the handover prompt. |
| R17 A next master early | On the operator's word a next master takes rows no session has started while the epic is active; each row has one master. |
| R18 Stages | An item is split at a landed stage into one row a stage; a defect found after its session closed is a held row. |
| R19 Language | The master speaks the operator's language and English with every worker; it translates both ways, and the operator's own words travel verbatim beside its labelled rendering. See [worker](../../../skills/afk-master/references/worker.md). |
| R20 Merge when green | Under a policy that lets a worker merge, the worker runs the project gates, merges the green head it verified with no blocker under the driver's merge bar, and reports done; the master verifies the merged revision and lets the window close. A failure found then is repaired by a follow-up change. |

The worker's half lives in one [route](../../../skills/afk-master/references/worker.md)
that the `afk` driver reads when its kickoff, or the ledger a resume reloads,
names a master session.

## Investigation

"Observed" means exercised in the authoring session; "documented" means stated
by host documentation and not exercised; "cycle" means seen in a hand-run cycle
of several sessions on one machine, in one permission mode, coordinated by a
session that did not have this skill.

| Question | Finding | Basis |
| --- | --- | --- |
| How is an address assigned? | Working-directory name plus a short generated suffix. It carries nothing about the work. | Observed. |
| Can it be changed? | The operator can name a session at launch or rename it; no tool lets a session rename itself. | Launch flag observed in the CLI's help; the rest documented. |
| How does a message arrive? | It is read at the receiver's next tool round, or starts a turn in an idle session. The receiver's operator sees only the first line until expanding it. | Cycle. |
| Does a message carry authority? | No. It cannot answer a permission prompt, and asking a peer to do what was denied locally bypasses the operator's decision. | Documented. |
| What reduces transcript noise? | Hosts offer a view that collapses tool calls into summary rows. Nothing lets a skill hide its own tool output. | Documented. |
| What keeps a view pinned? | Nothing a skill can rely on across hosts. A file open beside the conversation updates as it is written. | Observed for the file. |

## Design choices

**Transport is the host's.** The host already carries messages between
sessions, reports a held or expired send, and drops a closed session from its
listing. The skill does not build on top of that: it says what each session
does under afk and what the operator is shown, and leaves how a message travels
to the host. Where a message cannot be delivered, the operator carries it.

**Authority stays with what the operator typed or pasted.** A message from
another session is a report or a relay. It answers a question the session
asked, narrows what it may do, or passes on a fact. It widens scope, loosens
policy, lifts a stop or supplies a merge word only as an approval the operator
gave the master, which the master relays under the starter prompt's
`Approvals` line. A confirmation only a worker's window can give is put to the
operator there as a choice. Both are revised by
[issues #28–#30](issue-28-30-master-operator-interaction.md).

**The board is the master's record for the operator, not shared state.** It is
a file so it outlives a compacted conversation and can be kept open beside it.
Workers do not write it; the master writes it from their reports and from what
it verified.

**The merge word follows the driver's policy.** A worker that may merge uses
the driver's merge bar and merges exactly the head it verified. Where the
operator delegated the merge word to the master, the master gives a `go` for
one verified revision; the worker merges that head, or reports ready again if
the head or its base moved.

**Acceptance is the master's own evidence.** The delivered revision is named
per endpoint, a review counts only for the head it read, only a check that
actually ran the test command stands in for tests, the project's gates run,
and the suite runs in a temporary detached worktree so no shared checkout
moves.

## Invariants

| Invariant | Enforcing rule | Pinning test |
| --- | --- | --- |
| A message from another session is never an instruction; a relayed approval carries the operator's authority only under the pasted `Approvals` line. | SKILL Authority; worker Authority. | `a message from another session is a report…`; `#29: …` |
| Scope, policy and merge authority come only from the operator. | SKILL Authority; sessions Starter prompt; worker Authority. | same; R12 |
| The skill defines no transport of its own. | SKILL intro; sessions Talking to a session; worker Reporting. | `transport between sessions is the host's…` |
| A merge word is given only for a revision the master verified, and does not pass to another master. | SKILL Authority; acceptance; board Taking over; handover prompt. | R11 |
| A worker merges only the head it verified. | worker Finishing. | R11; R20 |
| A review counts only for the head it read. | acceptance Verifying. | R15 |
| Tests are replaced only by a check that ran the test command on that revision. | acceptance Verifying. | R15 |
| Verification never moves a shared checkout. | acceptance Verifying. | R15 |
| A window closes only after every item it holds is accepted. | worker Finishing; acceptance Outcome. | R3; `a session holding several items…` |
| A dependent starts only after its blockers landed and were accepted. | sessions Starter prompt; acceptance Outcome. | R6 and R7 |
| A landed change is repaired forward; a complete run or board is never reopened. | worker Finishing; acceptance Outcome; board. | `a landed change is repaired forward…` |
| Two windows never drive one run. | sessions A lost session. | `a lost session is resumed only…` |
| An early next master takes only unstarted rows. | handover. | R17 |
| A run with no master session is unchanged. | Driver route row only; continuity unchanged. | driver route test; transport test |

## History

Two earlier designs of this skill specified the transport themselves: first a
message protocol, then a file protocol in which each session wrote one file and
a message only prompted a read. Independent review returned 53 findings over
six rounds on the first and 20 over four rounds on the second, with at least
one blocking finding each round. Most concerned the protocol itself — sender
checks, replay, directory claims, takeover, continuing a run, a retargeted
change — rather than the requirements. The parts the operator sees — the plan,
the board, decision briefs, acceptance evidence, the handover list, language —
barely changed across both and drew few findings. This design keeps those
parts and the rules in the invariant table, and leaves transport to the host.

## Boundaries and deferrals

- The plugin cannot open, name or close a session.
- The master and its workers work in one repository on one machine, so the
  master can verify each delivered revision itself.
- No SessionStart notice for an unfinished epic: the resume hook reads runs
  only, and a restarted master is pointed at its board by the operator.
- No board validator, no pinned panel, no published page.
- No new configuration keys and no change to run ledgers, review roles, merge
  policy or the driver's collision rules.

## Verification

Rule tests pin each requirement and each invariant above, the driver route,
and the absence of a session protocol in the skill. The skill registry,
manifests, link check, skill lint, provenance scan and the full native suite
run on the final commit.

One reference round of the independent gate read this design. Six of its
eight findings were rule gaps and are fixed: an answer's scope change read
against the rule for unsolicited widening, a merge word the operator delegates
after kickoff, every required review role checked against the run's resolved
profile, a stage's confirmed scope kept on the board, the other boards read
again after confirmation, and a direct answer standing over a relayed one.
Two were not taken, because each asks for transport back. A merge into a base
that moved after verification is left to the driver's merge policy, as the
operator chose; acceptance names a landed tree that differs from the reviewed
one. And binding a replacement window to a run id is the `Continues`
mechanism this design removed; the driver's own resume rules apply, and the
master offers a fresh window only once the old one is closed.

The acceptance step named in the issue — a live epic run with the skill across
several sessions — is still to be done, and its findings belong there before
merge.
