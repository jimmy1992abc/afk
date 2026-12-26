# Acceptance

Read when a worker reports an item ready or done. A report is a claim; a window
is closed on what the master verified, not on what the session said.

## Which report ends a session

The endpoint follows the policy that worker resolved at its kickoff.

| Worker's endpoint | Report | Master's next step |
| --- | --- | --- |
| Merged, housekeeping finished | done | Verify, then tell it `accepted`. |
| Left open for the owner | ready | Verify, set `review`, list the change under `## Needs operator`. |
| Left open, merge word delegated to the master | ready | Verify, then give it a `go` naming the verified revision. |
| Local completion | done | Verify the local revision, then tell it `accepted`. |

Give a `go` only where the board's policy records that the operator delegated
the merge word to this master, with its source, a standing delegation still
stands after the [check of the other boards](../SKILL.md#authority), and the
report names no deferred structural finding. Every other verified ready waits for the owner,
and a deferred structural finding is listed with the change: only the operator
can own it.

Where the worker's policy lets it merge, acceptance follows the landing: the
worker ran the project gates before its merge, and acceptance verifies the
merged revision.

The operator may also approve the merge of a change left open in your window:
relay it under [relaying an approval](sessions.md#relaying-an-approval),
naming the revision you verified, and set the row to `working`; the worker
merges that head or reports ready again. A merge of a change left open is
learned from the operator, or read from the forge the next time the board is
updated — never by polling. Confirm it at the forge, tell the session, and set the row to `working`; the session finishes its
housekeeping and reports done.

## Verifying

Set the row to `checking` before anything else, then establish each of these
from its source. The delivered revision is the change's head for ready, the
revision that landed on the target branch for a merged done, and the recorded
local commit for local completion.

1. **Acceptance criteria and decisions.** Each row's criteria — for a stage,
   those its prompt's scope carries — and every decision recorded for it, as
   the operator's own words state it, are met by the cited change. This is
   product-owner acceptance, not a second code review; the reviews belong to
   the worker's waterfall, and the report must name their outcomes, the
   revision each read and where each is kept; read them there. Read the review
   roles the run resolved from its ledger: every required role has a passing
   outcome from a reviewer independent as that profile requires. A review counts
   only for the head it read: a review of an earlier commit is not evidence for
   a later one, whatever the report says. For a merged change the landed tree
   must be the reviewed head's tree; where they differ, the base moved under
   it and nobody reviewed the result: name that under `## Needs operator` and
   stay `checking` until the operator owns it or a review reads the landed
   revision.
2. **State.** The change's state at the forge, the branch it targets or
   landed on, the delivered revision, the item's state, and the check reading
   under the driver's
   [remote checks](../../afk/references/publication.md#remote-checks) rule: a
   skipped or deferred check is not a pass. For a merged change, read the
   checks of the head that was merged, the reading its merge relied on, since
   a check that runs only on a change never runs on the landed revision; for
   local completion, read the run's local-completion record instead of the
   forge.
3. **Tests.** The project's test command — the `test` line of `.afk/config.md`,
   which [afk-init](../../afk-init/SKILL.md) detects when it is blank — passes
   on the delivered revision; where none is found, that is a missing
   prerequisite under [cannot verify](#outcome), never a command of your own
   choosing. A completed required check that actually runs that command, bound
   by the forge to exactly that revision, is acceptable in its place; a status
   on the change alone is not, and neither is the report's own test claim. A
   done that follows a verified ready reuses that result only when both
   revisions have the same tree.
4. **Project gates.** Each gate the board's policy lists, and any the
   project's instruction file requires at the delivered revision, passes on
   it. A gate first found there is added to `## Policy`, passed on to every
   live session and carried by every prompt issued after. Where a gate reports
   what it did not evaluate, that part is unverified until it is read. A gate
   that did not pass is settled only by a [gate ruling](#gate-rulings) or by
   the operator.
5. **Housekeeping**, for done: what the item created is gone — its merged
   branch and any worktree only it used — and nothing uncommitted is left
   behind. The branch of a local completion is kept.

Run the suite in a temporary detached worktree at the delivered revision, which
you create and remove yourself. Use your own checkout only when it is clean and
already at that revision; never in a worker's, and never by moving a checkout
other sessions share. Follow the [quiet transcript](../SKILL.md#quiet-transcript)
rule and retain the full output as `verify/S<n>-<revision>.log` in the epic
directory. Establish every step that applies before answering, so one `rework`
carries every failure.

With economy on, read diffs and logs as
[economy mode](../../afk/references/economy.md#master) says; every step above
still runs.

## Gate rulings

Three [standing keys](planning.md#standing-rulings) let you settle a project
gate that did not pass, or a sign-off a project rule asks of the operator. You
read these keys and never write them.

| Key | What you may settle with it |
| --- | --- |
| `gate-ratifies` | A sign-off: a named reviewer family's pass, with no finding, on a head that carries the text stands as the operator's. |
| `gate-waiver` | A finding you verified as false, on code that gate passed before. |
| `waiver-classes` | A finding you verified as one of the named classes, as the grant line describes them. |

Only where the merge word is delegated to you, and one head at a time:

1. **Read the key** with the helper that
   [standing rulings](planning.md#standing-rulings) names. Where it does not
   stand, the operator decides, as without it.
2. **Verify what it rests on**, at its source. A pass ratifies only when it
   comes from the role to which the run's resolved profile gave that family as
   its preferred reviewer: read both in the worker's ledger and in the review's
   own record. A fallback's pass ratifies nothing, whatever its family.
3. **Write one row** under `## Decisions`: the ruling id the helper printed,
   which binds the key's value and its grant line; the finding, or the text
   with the file that holds it; the head; and why it is covered. Tell the
   operator in the next post.
4. **Use it.** The row takes effect only in your `go` for that head, which
   names it. Nothing else carries it: told to a worker before the `go`, its id
   is a reference and no permission. Right before the `go`, run the helper
   again: it still prints the row's ruling id, the row still covers what the
   gate reports, and the row's head is the head of the `go`. Otherwise the row
   is spent, and you start again at step 1. The read of the other boards before
   a `go` covers these keys too: a later word of the operator recorded on any
   board narrows or withdraws them here.

A commit that records the sign-off in a tracked file makes a new head like any
other. Read what changed since the head the pass read. Where the signed text is
unchanged, add a row for the new head that names the first one; where it is
not, the text needs a new pass. The tracked file cites the first row's decision
id and is never rewritten for a later one: later rows live on the board alone.

A confirmed finding on the change's own new lines is never waived. A signed
approval envelope stays the operator's own act, and so does whatever else the
operator keeps under `## Policy`.

## Outcome

- **Pass on done** → set `done` and tell the session `accepted`, naming the
  revision. Record under `## Due later` what the item still owes after
  acceptance: a check that can only be read after a release, on a date or on
  an event.
- **Pass on ready** → set `review`; or, under the rule above, give the `go`,
  record it under `## Decisions` with the revision, and set `working`.
- **Fail** → set `rework` and tell the session `rework` with the command,
  revision and output locator. Never repair it here. On a change that has
  already landed, the repair is a follow-up change; reverting it is the
  operator's decision.
- **Cannot verify** — the suite cannot run, the forge does not answer — → stay
  `checking`, name the missing prerequisite under `## Needs operator`, and
  never accept on the report alone.

A verdict stands for the revision it names. A row in `review`, or holding a
`go`, whose session reports another head or another target branch is verified
again, and the `go` it held is spent.

A session that holds several items is told it may close only once every item
it holds is accepted, or held at a checkpoint the operator chose. When it
shows its close-window block, tell the operator in plain text, naming that
window by session id and address: `S<n>'s window (<address>) can be closed.`
In a [pool](pool.md#placing-work), set its window `awaiting clear` and choose
its next row instead of that line: the `/clear` joins the operator's acts
once, and the row's `ready to clear` status carries it after.
Never show the bare block for it: in your window it reads as an instruction to
close yours, and your window shows the block only at
[wrap-up](board.md#ending-the-epic), never while a worker session is live, a
suite holds the host, or a change you must verify or merge is open. The
session then no longer counts toward the session limit, and that turn's post
carries the [session table](board.md#the-session-table), above the full list
or, with economy on, in its place.

Once a change is confirmed landed, tell every live session that shares files
with it, targets the same branch and has not landed its own change: the
revision, the branch and the files.

A blocker is cleared only when its change has both landed and been accepted.
Record a session's [starter prompt](sessions.md#starter-prompt) once every
blocker of every row it holds is cleared and the session limit has a place for
it, and move those rows to `ready` then; until then a row stays `blocked`, its
note naming what it still waits on. A session that closes, stops or is lost
frees a place under the [session limit](planning.md#session-limit), but the
next waiting session is offered only while the live sessions are below it,
measured then, and its prompt is posted only on request. Once this master is
at its [size](planning.md#intake) or has been compacted, the next phase point
gives the new-master recommendation instead of an offer, and when its last
live session closes it starts the [wrap-up](board.md#ending-the-epic). An
accepted item
whose change has not landed leaves its dependents `blocked`;
list what would land it under `## Needs operator`. Record follow-ups a report
names under [handover](handover.md).
