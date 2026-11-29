# Acceptance

Read when a report shows an item `ready` or `done`. A report is a claim; a
window is closed on what the master verified, not on what the session said.

## Which report ends a session

The endpoint follows the policy that worker resolved at its kickoff.

| Worker's endpoint | Item state | Master's next step |
| --- | --- | --- |
| Merged, housekeeping finished | `done` | Verify, then write `accepted`. |
| Left open for the owner | `ready` | Verify, set `review`, list the change under `## Needs operator`. |
| Left open, awaiting a `go` | `ready` | Verify, then write `go` naming the verified revision and its target branch. |
| Local completion | `done` | Verify the local revision, then write `accepted`. |

Write a `go` only where the board's policy records that the operator delegated
the merge word to this master directory, with its source, the report says the
item awaits a `go`, and it names no deferred structural finding. Every other
verified `ready` waits for the owner: its session cannot merge, the merge word
is not yours to give, or its change carries a finding only the operator can
own. List that finding with the change.

Where the worker's policy lets it merge, acceptance follows the landing: the
worker ran the project gates before its merge, and acceptance verifies the
merged revision.

A merge of a change left open is learned from the operator, or read from the
forge the next time the board is updated — never by polling. Confirm it at the
forge, then write `merged` and set the row to `working`; the session finishes
its housekeeping and shows the item `done`. A session's window is closed only
once every item it holds is `accepted`, or is held at a reported checkpoint.

## Verifying

Set the row to `checking` before anything else, then establish each of these
from its source. The delivered revision is the change's head for `ready`, the
revision that landed on the target branch for a merged `done`, and the recorded
local commit for local completion.

1. **Acceptance criteria and decisions.** Each row's criteria — for a stage,
   those its prompt's scope carries — and every decision recorded for it, as
   the operator's own words state it, are met by the cited change. This is
   product-owner acceptance, not a second code review; the reviews belong to
   the worker's waterfall, and the report must name their outcomes, the
   revision each read and where each is kept; read them there. Each required
   role's outcome covers the head that was delivered or merged: a review of an
   earlier commit is not evidence for a later one, whatever the report says,
   because the driver's readiness rests on current-revision stamps. For a
   merged change the landed tree must be the reviewed head's tree; where they
   differ, the base moved under it and nobody reviewed the result: name that
   under `## Needs operator` and stay `checking` until the operator owns it or
   a review reads the landed revision.
2. **State.** The change's state at the forge, the branch it targets or
   landed on — the repository's default unless the operator named another —
   the delivered revision, the item's state, and the check reading under the
   driver's
   [remote checks](../../afk/references/publication.md#remote-checks) rule: a
   skipped or deferred check is not a pass. For a merged change, read the
   checks of the head that was merged, the reading its merge relied on, since
   a check that runs only on a change never runs on the landed revision; for
   local completion, read the run's local-completion record instead of the
   forge, because `remote-ci: off` takes no reading.
3. **Tests.** The project's test command — the `test` line of `.afk/config.md`,
   which [afk-init](../../afk-init/SKILL.md) detects when it is blank — passes
   on the delivered revision; where none is found, that is a missing
   prerequisite under [cannot verify](#outcome), never a command of your own
   choosing. A completed required check that runs that command, bound by the
   forge to exactly that revision, is acceptable in its place; a status on the
   change alone is not, and neither is the report's own test claim. A `done`
   that follows a verified `ready` reuses that result only when both revisions
   have the same tree.
4. **Project gates.** Each gate the board's policy lists, and any the
   project's instruction file requires at the delivered revision, passes on
   it. A gate first found there belongs to that change until it lands; once
   it has landed, add it to `## Policy`, to the `## Gates` of every live
   session's orders and to every prompt issued after. Where a gate reports
   what it did not evaluate, that part is unverified until it is read.
5. **Housekeeping**, for `done`: what the item created is gone — its merged
   branch and any worktree only it used — and nothing uncommitted is left
   behind; after the session's last item, with none `stopped`, its scheduled
   tick and remaining worktree are gone too and its run is `complete`. A
   session that holds a `stopped` item keeps its run active at a checkpoint.
   The branch of a local completion is kept.

Run the suite in a temporary detached worktree at the delivered revision, which
you create and remove yourself. Use your own checkout only when it is clean and
already at that revision; never in a worker's, and never by moving a checkout
other sessions share. Follow the [quiet transcript](../SKILL.md#quiet-transcript)
rule and retain the full output as `verify/S<n>-<revision>.log` in your
directory. Establish every step that applies before writing the verdict, so one
`rework` carries every failure.

## Outcome

- **Pass on `done`** → write `accepted` naming the revision and set `done`.
  Record under `## Due later` what the item still owes after acceptance: a
  check that can only be read after a release, on a date or on an event.
- **Pass on `ready`** → set `review`; or, under the rule above, write the `go`,
  record it under `## Decisions` with the revision, and set `working`.
- **Fail** → set `rework` and write the `rework` verdict with the command,
  revision and output locator. Never repair it here. On a change that has
  already landed, the repair is a follow-up change; reverting it is the
  operator's decision.
- **Cannot verify** — the suite cannot run, the forge does not answer — → stay
  `checking`, name the missing prerequisite under `## Needs operator`, and
  never accept on the report alone.

A verdict stands for the revision it names. A row in `review`, or holding a
`go`, whose report shows another head or another target branch is verified
again, and a `go` it held is removed.

Whenever a row becomes `done` or is held, set its session's `## Close` to
`yes` once every row that session holds is `done`, or is `handover` at a
checkpoint its report shows, and tell the operator the window can be closed
when it shows the closing line. Set it back to `no` as soon as a report shows
an item that is neither. A session whose `## Close` is `yes` no longer counts
toward the session limit.

Once a change is confirmed landed at the forge, accepted or not, add it under
`## Landed`, with the branch it landed on, in the orders of every live session
that shares files with it, targets that branch and has not landed its own
change.

Once an accepted item's change has landed, look at every row it blocked. A
blocker is cleared only when its change has both landed and been accepted:
issue a session's [starter prompt](sessions.md#starter-prompt) once every
blocker of every row it holds is cleared, and move that session's rows to
`ready` then. Until then a row stays `blocked`, its note naming what its
session still waits on. When a
session's `## Close` is set, or it stops or is lost, issue in that same turn
the starter prompt of the next session that waits only on the session limit.
An accepted item whose change has not
landed leaves its dependents `blocked`; list what would land it under
`## Needs operator`. Record follow-ups a report names under
[handover](handover.md).
