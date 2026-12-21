# Economy mode

Read at kickoff, and at each step below while economy is on. Economy trims
optional work the operator chose not to pay for. It never trims a required
gate. With economy off, every step runs as its own reference states, and this
file adds nothing.

## Resolving the mode

Read `## economy` → `economy:` in `.afk/config.md`. When the key is absent or
blank, it is `on`, the operator's chosen default. `off` turns it off. Any
other value is a configuration error: report it once and read it as `on`.
Economy trims no required step, so the default is never the riskier side.
Record the value and its source (`config` or `default`): the driver in its
ledger, the master under `## Policy`.

## What it never trims

Economy on or off, these run as their references state:

- the internal review, whose model tier is the only thing economy changes in
  it;
- every required external role and its closure loop;
- the full suite once on the final commit;
- every project gate, before an item is reported and before a merge;
- the remote check reading;
- any check a project's rules make mandatory, as its rules state;
- complete logs retained at their locators;
- the master's acceptance steps: the criteria, the per-head review reads, the
  state and check reading, its own suite run on the delivered revision, the
  project gates and the housekeeping. The master never takes a worker's
  reported counts in place of its own reading.

A supported P1 is never left open by a trimmed round.

## Worker

The driver, the stages it runs, and a master-assigned session:

1. **Critic rounds.** A design debate and the implementation self-review run
   one round, then one narrow re-check of that round's repairs. A further
   round runs only when the re-check raises a supported P1 or leaves one
   open. The re-check
   gives each finding the round repaired a disposition: Fixed when it is
   closed; otherwise a P1 stays open, which means another round, and a P2 or
   minor is Deferred with its reason.
   After the
   re-check the debate ends when no finding is untriaged or contested, no
   supported P1 is open and no claim the design depends on is unverified; a
   contested finding is first settled by the focused verification
   [review convergence](review-convergence.md#finding-admission) requires. A
   P2 or minor the re-check raises is Deferred with its reason.
2. **Optional extras.** No extra history dump where a locator serves; no
   mutation set beyond the changed functions; no re-run of a replay or
   comparison whose code under test has not changed since its last result;
   no re-run of a failing-first test nobody asked for.
3. **Reports.** A status to the master or the operator is at most five
   lines. A test result is one line: the counts, the log locator and the next
   step. A stage report to the master lists only findings, decisions asked and
   deviations, and never restates the message it answers. A child stage's
   return keeps every field [delegation](delegation.md#child-return-and-driver-adoption)
   and [stage output](output.md) require, and the evidence an item's finish
   requires is still given, as locators. A long step's notice is one line
   besides these: the step and the UTC time it is expected to end, as
   [worker](../../afk-master/references/worker.md#reporting) lists it, so the
   master's stall check waits.
4. **Subagents.** Search and mechanical work run on the economy tier, a
   reviewer or critic on the standard tier, and the frontier tier only for
   design and risky implementation. The tiers are those of the
   [model labels](../../afk-master/references/planning.md#model-labels),
   placed on whatever models the host offers. A reviewer of a design-heavy or
   high-blast-radius change keeps its stage's own model line.
5. **Reading.** No re-read of a file to verify an edit the tool already
   confirmed; a log is read as its counts and failing lines.

## Master

- **Archive the board once `board.md` passes about 40 KB**, as well as at
  each release, so every reload stays small.
- **One post a turn, holding only open rows, and board writes batched to one
  a turn**, save the `checking` write a verification makes first. The board
  file still keeps every row. The full-list post waits for plan confirmation,
  wrap-up or the operator's asking; a session finishing gets a live-work
  post.
- **No stall check while a session is in a long step it announced, until the
  time it stated has passed.** Its check time is the later of that time and
  its stall time, and the one wakeup goes to the earliest check time across
  sessions, so every check still comes.
- **Read a diff by its counts, hashes and hunk headers, and a log by its
  counts and failing lines; read a full diff only where the project's rules
  require an elevated review of the surface it touches.**

These are level 3 workflow instructions: they name what a session may leave
out, and nothing here checks that it did.
