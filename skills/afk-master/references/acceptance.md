# Acceptance

Read when a worker reports `READY` or `DONE`. A worker's report is a claim; a
window is closed on what the master verified, not on what the session said.

## Which report ends a session

The endpoint follows the policy that worker resolved at its kickoff.

| Worker's endpoint | Report | Master's next step |
| --- | --- | --- |
| Merged, housekeeping finished | `DONE` | Verify, then release. |
| Left open for the owner | `READY` | Verify, set `review`, list the change under `## Needs operator`. |
| Left open, merge word delegated to the master | `READY` | Verify, then send `GO` naming the verified revision. |
| Local completion | `DONE` | Verify the local revision, then release. |

The delegated row applies only where the board's policy records that the
operator delegated the merge word, with its source. Without that record a
verified `READY` waits for the owner.

Where the worker's policy lets it merge, acceptance follows the landing: the
worker ran the project gates before its merge, and acceptance verifies the
merged revision before the release.

A merge of a change left open is learned from the operator, or read from the
forge the next time the board is updated — never by polling. Confirm it at the
forge, then send `MERGED` and set the row to `working`; the session finishes
its housekeeping and reports `DONE`. After a `GO` the session merges that
revision itself; one whose change or base moved since `READY` reports `READY`
again instead of merging, and that `GO` covers nothing further. A session is
released only from `DONE`.

## Verifying

Set the row to `checking` before anything else, then establish each of these
from its source. The delivered revision is the change's head for `READY`, the
revision that landed on the target branch for a merged `DONE`, and the recorded
local commit for local completion.

1. **Acceptance criteria and decisions.** Each item's criteria, and every
   decision recorded for it, are met by the cited change. This is
   product-owner acceptance, not a second code review; the reviews belong to
   the worker's waterfall, and the report must name their outcomes, the
   revision each read and where each is kept; read them there. Each required
   role's outcome covers the head that was delivered or merged: a review of an
   earlier commit is not evidence for a later one, whatever the report says,
   because the driver's readiness rests on current-revision stamps.
2. **State.** The change's state at the forge, the delivered revision, the
   item's state, and the check reading under the driver's
   [remote checks](../../afk/references/publication.md#remote-checks) rule: a
   skipped or deferred check is not a pass. For a merged change, read the
   checks of the head that was merged, the reading its merge relied on, since
   a check that runs only on a change never runs on the landed revision; for
   local completion, read the run's local-completion record instead of the
   forge, because `remote-ci: off` takes no reading.
3. **Tests.** The project's test command — the `test` line of `.afk/config.md`,
   else the detected default — passes on the delivered revision. A completed
   required check that runs that command, bound by the forge to exactly that
   revision, is acceptable in its place; a status on the change alone is not,
   and neither is the report's own test claim. A `DONE` that follows a verified
   `READY` reuses that result only when both revisions have the same tree.
4. **Project gates.** Each gate the board's policy lists passes on the
   delivered revision. Where a gate reports what it did not evaluate, that part
   is unverified until it is read.
5. **Housekeeping**, for `DONE`: what the item created is gone — its merged
   branch and any worktree only it used — and nothing uncommitted is left
   behind; after the session's last item, its scheduled tick and remaining
   worktree are gone too and its run is `complete`.

Run the suite in a temporary detached worktree at the delivered revision, which
you create and remove yourself. Use your own checkout only when it is clean and
already at that revision; never in a worker's, and never by moving a checkout
other sessions share. Follow the [quiet transcript](../SKILL.md#quiet-transcript)
rule and retain the full output as
`.afk/epics/<epic-id>/verify/S<n>-<revision>.log`. Establish every step that
applies before answering, so one `REWORK` carries every failure.

## Outcome

- **Pass on `DONE`** → set `done`. Once every row the session holds is `done`,
  send `RELEASE`, and tell the operator the window can be closed when it shows
  the closing line; a held or refused `RELEASE` goes under `## Needs operator`.
  Record under `## Due later` what the item still owes after acceptance: a
  check that can only be read after a release, on a date or on an event.
- **Pass on `READY`** → set `review`. Where the policy records the delegated
  merge word, instead record the go under `## Decisions` with the revision,
  send `GO` and set `working`.
- **Fail** → set `rework` and send `REWORK` with the command, revision and
  output locator. Never repair it here. On a change that has already landed,
  the repair is a follow-up change; reverting it is the operator's decision.
- **Cannot verify** — the suite cannot run, the forge does not answer — → stay
  `checking`, name the missing prerequisite under `## Needs operator`, and
  never release on the report alone.

Once an accepted item's change has landed, move to `ready` every row it blocked
that no other unlanded item still blocks, and issue its
[starter prompt](sessions.md#starter-prompt), and send `LANDED` to every live
session whose unlanded change shares files with it; one whose open change had
already reported `READY` returns to `working` and reports again once it has
taken the change in. An accepted item
whose change has not landed leaves its dependents `blocked`; list what would
land it under `## Needs operator`. Record follow-ups the report names under
[handover](handover.md).
