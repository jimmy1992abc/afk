# Master session: approvals, worker-window choices and the board post

Issues #28, #29 and #30 revise how the [master session](issue-25-master-session.md)
deals with the operator. They come from running an epic with the skill. In
that run the operator was sent to worker windows to type approvals, had to
repeat each approval once per worker, and got a board post that carried more
than they needed.

## Contract

| Issue | Delivery |
| --- | --- |
| #28 A confirmation in a worker's window is a choice | The master never sends the operator to a worker's window with words to type. Where only that window can give a confirmation, the master sends the worker the request, and the worker puts it to the operator as one choice: `Agree`, `No` or `Other`. The answer is the operator's word in that window; the worker records it and reports it. See [sessions](../../../skills/afk-master/references/sessions.md#asking-in-a-workers-window) and [worker](../../../skills/afk-master/references/worker.md#asking-the-operator-here). |
| #29 An approval given to the master reaches every worker | An approval the operator gives in the master's window reaches every session on the board and every prompt issued later, unless the operator limits it or it is about one session's own item. That covers a change of scope, a looser policy, a lifted stop, the merge word, a merge of a verified change and an authorisation. The master relays the operator's words with their source. A worker applies the relay only from the master it reports to. See [sessions](../../../skills/afk-master/references/sessions.md#relaying-an-approval). |
| #30 The board post is the task list and the operator's decisions | A post holds only two things. The first is the task list: item (issue or PR number), title, suggested model, status, and a brief of the session. The second is the entries under `## Needs operator`. Status is shown as ✅, `working` or `not started`, mapped from the board's ten statuses. See [board](../../../skills/afk-master/references/board.md#posting-the-board). |

## Design choices

**Relayed authority comes from what the operator pasted.** Each starter prompt
carries a fixed `Approvals` line: the operator's approvals, relayed by the
master with the operator's words and source, bind that session. The operator
reads that line before pasting the prompt, and the worker's acceptance of a
relay traces back to it. What still never travels as an approval is the
master's own judgment, its reading of a source, and anything sent by a session
other than the worker's master.

**What stays in a worker's window.** After #29 three kinds of confirmation
still belong there:

- **Accepting a new master.** A session's claim to have taken the epic over
  cannot be accepted on that session's own say-so, so the worker asks the
  operator.
- **A relayed approval that disagrees with what the operator said in that
  window.** The worker keeps to the narrower of the two until the operator
  chooses, because the rules fail toward less exposure.
- **A prompt the host itself shows**, such as a permission prompt or a held
  message. No message answers a host prompt.

For the first two, #28 removes the cost: the worker asks with a choice instead
of the operator typing words.

**The post is a view.** Acceptance, starting a dependent session and handover
all branch on the board's ten statuses, so the file keeps them. The post maps
them to three shown values. The difference goes in the brief: blocked by
which item, waiting on which decision, lost, or held. `## Due later` leaves
the post, because a check that needs the operator is already under
`## Needs operator`, and the rest travels in the handover prompt.

## Invariants

| Invariant | Enforcing rule | Pinning test |
| --- | --- | --- |
| No rule sends the operator to a worker's window with words to type. | SKILL Authority; sessions; board Needs operator and Taking over. | `#28: …` |
| A worker accepts a new master only on the operator's choice in its window. | worker Authority; worker Asking the operator here; board Taking over. | `#28: …` |
| A relay that disagrees with the worker's own window applies the narrower until the operator chooses there. | worker Authority; worker Asking the operator here. | `#28: …` |
| A relay binds only through the pasted prompt's `Approvals` line, and only from the worker's master. | sessions Starter prompt; worker Authority. | `#29: …`; `a message from another session is a report…` |
| Only the operator's own approvals travel; the master's judgment never does. | SKILL Authority; sessions Relaying an approval; worker Authority. | `#29: …`; R12 |
| No relay answers a host permission prompt. | sessions Relaying an approval; worker Authority. | `#29: …` |
| A merge, by `go` or by relayed approval, is of the head the master verified. | acceptance; worker Finishing. | `#29: …`; R11 |
| Every board status maps to exactly one shown status. | board Posting the board. | `#30: …` |
| An unstarted item's brief says why. | board Posting the board. | `#30: …`; R1 |

## Boundaries

- These are level 3 rules, the same as the rest of the skill. Nothing checks
  that a master relays only the operator's words, or that a worker checks
  where a relay came from.
- No new configuration key. The board file keeps its shape apart from the
  `## Items` title column and the PR number added to the item.

## Verification

Rule tests pin each row above. The skill lint, link check, manifest check,
provenance scan, markdown lint and the native suite run on the final commit.
Whether the shorter post and the in-window choices actually lower the
operator's load is for the next live epic to show.
