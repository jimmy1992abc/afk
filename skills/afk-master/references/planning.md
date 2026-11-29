# Planning an epic

Read at intake, before any session starts, and again whenever an item joins the
epic. Read [board](board.md) before recording the result.

## Intake

1. **Require the item set and its horizon.** The operator names the items and
   whether they are for the day or the whole cycle. Record the item set in the
   operator's words and the horizon as `day` or `cycle`; anything longer than
   a day is a `cycle`.
2. **Read every item** — title, body, discussion, linked work, stated
   dependencies — from the forge [environment](../../afk/references/environment.md)
   resolves. Read only as much code as sizing needs; send a large read to a
   child.
3. **Check the other boards.** An item that another `active` board under
   `.afk/epics/` holds, in a status other than `done` or `handover`, → stop and
   ask the operator: two masters would issue two plans for one item.
4. **Retain the operator's policy with its source:** merge policy, who gives
   the merge word, CI mode, constraints, model preferences, how many sessions
   may run at once. An unset value stays unset here; each worker resolves its
   own defaults at kickoff. A handover prompt's `Policy last stated` is what
   the operator told another master: confirm each line with the operator
   before recording it, and never record a merge word from it.
5. **Retain the project's own gates.** From the project's instruction file,
   record every check it requires before a change lands that neither the test
   command nor a forge check runs. Each
   [starter prompt](sessions.md#starter-prompt) carries them, the worker runs
   them before it reports or merges, and [acceptance](acceptance.md) runs them
   again; a gate nobody listed is a gate nobody ran.

## Session plan

Analyse how many sessions the items need before any work starts.

- **One item, one session.** A fresh session carries no other item's context
  and can be released as soon as its item is accepted.
- **Share a session only when the items are both related and small.** Related:
  both change the same narrow surface, and each can still be verified on its
  own, because the driver runs one item's waterfall at a time; items that
  cannot be verified apart are planned as one item. Small: mechanical, well
  specified, a brief design. Either condition alone is not enough. An item that
  needs another's landed change never shares its session: a session's own
  change may stay open while its next item starts.
- **Every item belongs to exactly one session.** Worker runs with overlapping
  scopes collide under the [run-claiming rules](../../afk/references/continuity.md).
- **Order by dependency and by contention.** An item that needs another's
  landed change is blocked by it. Items that rewrite the same narrow region run
  one after the other even without a logical dependency. Items that only share
  a large file may run together: record the shared files, name them in each
  [starter prompt](sessions.md#starter-prompt), and the later one to land takes
  the base in first.
- **A split follows landed stages.** A split the operator wants — for an item
  too large for one session, or one whose stages suit different models — is
  made at a landed change: one row and one session a stage. The rows share the
  tracker id, each names its stage in its subject, and a later stage is
  `blocked` by the one before it. It starts from what landed, so the earlier
  deliverable must carry what a session without that context needs. Each
  stage's deliverable, criteria and exclusions are confirmed with the plan,
  recorded under `## Decisions` against its row, and carried in its starter
  prompt's scope, because the item text covers every stage.
- **An item too large for one session is not started.** Hold it under
  [handover](handover.md); propose a split only when the operator wants it in
  this epic.

## Model labels

Label each session with the model suited to its work, and say why in one clause.

| Tier | Work it suits |
| --- | --- |
| Frontier | Ambiguous requirements, cross-cutting design, high blast radius, an unknown root cause. |
| Standard | Well-specified implementation with ordinary review. |
| Economy | Mechanical, narrow, fully specified change. |

Name a concrete host and model only from what the operator stated or the
current host lists; otherwise give the tier and say the model is the operator's
to choose. Place the operator's models on the tiers from what the operator said
or the host's own documentation, and show that mapping in the plan, so a wrong
placement is corrected before it is spent. The operator's stated preference
wins over the tier. The label names that session's implementer, so its reviewer
independence is resolved by the worker's own kickoff, not here.

Use each host the operator named where the work suits it. A session whose host
cannot message this one needs the operator to carry every message both ways,
so give it self-contained items and say so in the plan.

When a session reports another model than its label, record it. Tell the
operator only when the reported tier is below the planned one: that is a
quality decision the operator did not make.

## Confirming the plan

Present one table — session id, subject, items, model and reason, and whether
it starts now or after a named item — followed by anything held for handover and
any item needing a split. State how many sessions can run at once and what
limits it. Wait for the operator's confirmation once; the plan decides how the
operator's sessions and models are spent. After confirmation, check the other
boards again as at intake, write the [board](board.md), and issue the
[starter prompts](sessions.md#starter-prompt) for every session that can
start.

An item added later is planned by these same rules before it gets a session.
