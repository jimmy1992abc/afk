# Acceptance

Read when a worker reports `READY` or `DONE`. A worker's report is a claim; a
window is closed on what the master verified, not on what the session said.

## Which report ends a session

The endpoint follows the policy that worker resolved at its kickoff.

| Worker's endpoint | Report | Master's next step |
| --- | --- | --- |
| Merged, housekeeping finished | `DONE` | Verify, then release. |
| Left open for the owner | `READY` | Verify, set `review`, list the change under `## Needs operator`. |
| Local completion | `DONE` | Verify the local revision, then release. |

A merge of a change left open is learned from the operator, or read from the
forge the next time the board is updated — never by polling. Then send
`MERGED`; the session finishes its housekeeping and reports `DONE`. A session
is released only from `DONE`.

## Verifying

Set the row to `checking`, then establish each of these from its source:

1. **Acceptance criteria.** Each item's criteria are met by the cited change.
   This is product-owner acceptance, not a second code review; the reviews
   belong to the worker's waterfall, and the report must name their outcomes.
2. **State.** The change's state at the forge, the delivered revision on the
   target branch, the item's state, and the check reading for that revision.
3. **Tests.** The project's configured test command passes on the delivered
   revision, run in a checkout no session is editing. A completed required
   check the forge binds to exactly that revision is acceptable in its place; a
   status on the change alone is not.
4. **Housekeeping**, for `DONE`: what the session created is gone — its merged
   branch, its linked worktree, any scheduled tick — nothing uncommitted is
   left behind, and its run is `complete`.

Follow the [quiet transcript](../SKILL.md#quiet-transcript) rule for the test
run, and retain its full output under the epic directory.

## Outcome

- **Pass on `DONE`** → set `done`, send `RELEASE`. The session then posts its
  closing line, and the board tells the operator that window can be closed.
- **Pass on `READY`** → set `review`.
- **Fail** → set `rework` and send `REWORK` with the command, revision and
  output locator. Never repair it here.
- **Cannot verify** — the suite cannot run, the forge does not answer — → stay
  `checking`, name the missing prerequisite under `## Needs operator`, and
  never release on the report alone.

Once an accepted item's change has landed, move every row it blocked to `ready`
and issue its [starter prompt](sessions.md#starter-prompt). An accepted item
whose change has not landed leaves its dependents `blocked`; list what would
land it under `## Needs operator`. Record follow-ups the report names under
[handover](handover.md).
