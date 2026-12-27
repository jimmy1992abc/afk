# Planning an epic

Read at intake, before any session starts, and again whenever an item joins the
epic. Read [board](board.md) before recording the result.

## Intake

Run the [kickoff](../SKILL.md#kickoff) checks first. A master started with
[`continue`](continuous.md#starting-with-continue) has no intake.

1. **Require the item set and its horizon.** The operator names the items and
   whether they are for the day or the whole cycle. Record the item set in the
   operator's words and the horizon as `day` or `cycle`; anything longer than
   a day is a `cycle`.
2. **Read every item** — title, body, discussion, linked work, stated
   dependencies — from the forge [environment](../../afk/references/environment.md)
   resolves. Read only as much code as sizing needs; send a large read to a
   child. For an old item, plan the
   [check against today](../../afk-spec-planner/SKILL.md#1--read-the-issue) as
   its session's first step.
3. **Check the other boards.** An item that another `active` board under
   `.afk/epics/` holds, in a status other than `done` or `handover`, → stop and
   ask the operator: two masters would issue two plans for one item. A board
   that holds only its header fields has its rows in a
   [state file](continuous.md#the-state-file).
4. **Reconcile the open list.** When a handover prompt started this master,
   read the tracker's open list once — numbers, titles and labels only — and
   reconcile it with the prompt's held rows: drop a row whose item closed
   elsewhere, merge duplicates, and list to the operator, as one question,
   every open follow-up an earlier board under `.afk/epics/` records as opened
   that the prompt does not carry. Never take one of them on your own; only
   the operator's answer adds it, and step 3 checks each item it adds. Check
   each `park` row's event or date: a row whose event has happened or whose
   date has passed becomes `next`, and the rest take no slot.
5. **Retain the operator's policy with its source:** merge policy, who gives
   the merge word and whether that delegation is standing, CI mode,
   constraints, model preferences, a stall interval, how many sessions may run
   at once, and a standing approval to open every follow-up as an Issue. An
   unset value stays unset here; each worker resolves its own defaults at
   kickoff. A handover prompt's `Policy last stated` is what the operator told
   another master: confirm each line with the operator before recording it,
   and never record a merge word from it. Record a standing delegation from the
   prompt's `Merge word` line, with its source and time, without asking again.
   Without a handover prompt, read `## Policy` on every board under
   `.afk/epics/`: the latest standing grant recorded there is yours, as any
   later withdrawal or narrowing left it; record it the same way. Where
   `.afk/master/guide.md` exists, read its rules, and take the merge word from
   [its line](continuous.md#the-merge-word) alone. Read
   `## standing` in `.afk/config.md` as [standing rulings](#standing-rulings)
   says, and resolve the economy mode as
   [economy](../../afk/references/economy.md#resolving-the-mode) says and the
   [finding classes](../../afk/references/review-convergence.md#finding-classes)
   as theirs says; record all three under `## Policy`.
6. **Retain the project's own gates.** From the project's instruction file,
   record every check it requires before a change lands that neither the test
   command nor a forge check runs. Each
   [starter prompt](sessions.md#starter-prompt) carries them, the worker runs
   them before it reports or merges, and [acceptance](acceptance.md) runs them
   again; a gate nobody listed is a gate nobody ran.
7. **Offer a pool where the host has cross-session messages**: a fixed set of
   worker windows, each kept on one model, that the operator clears and you
   refill. Where step 5 recorded `pool-prompt-binds` standing at `off`, and
   the operator has given no later word for this board, offer none and ask
   nothing about one, as [pool](pool.md#setting-it-up) says. Once the
   operator agrees, set it up as [pool](pool.md#setting-it-up) says. A pool master is
   [continuous](continuous.md): the size and compaction steps
   below do not bind it.
8. **Size this master.** One master takes 4 to 6 PBIs, and 8 is the ceiling.
   A PBI is one `## Items` row with its own delivery; small items bundled into
   one change count as one, and a [`fold`](handover.md#triage) row counts with
   the session it joins. With the
   [finding classes](../../afk/references/review-convergence.md#finding-classes)
   off, reserve at least one PBI for held follow-ups: the
   drain slot. It takes held `next` rows oldest first, small related ones
   bundled into one session that counts as one PBI, planned and confirmed like
   any other session. With more items than fit, propose a split:
   the first 4 to 6 here, or 3 to 5 beside a drain slot, the rest held as
   `handover` rows for the next master.
   A PBI is taken once a session starts it or is assigned it. Once 6 PBIs are
   taken, this master is at its size: offer no session for a new item. A 7th
   or 8th joins only when the operator asks to add it to this master; at 8,
   decline any further item. Record the size and any drain slot under
   `## Policy`.
9. **Stop at the first compaction.** Once this session has been compacted
   after filling its context, it takes no new PBI, whatever the count. Items
   already in flight finish here. Record the compaction under `## Policy`.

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
- **Features come first.** With the finding classes on, no slot is kept for
  held follow-ups: they take at most one session at a time, the repair session,
  an A before a B, planned and confirmed like any other.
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
  tracker id, each names its stage in its title, and a later stage is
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

| Tier | Work it suits | Claude model |
| --- | --- | --- |
| Frontier | Ambiguous requirements, cross-cutting design, high blast radius, an unknown root cause. | Fable |
| Standard | Well-specified implementation with ordinary review. | Opus |
| Economy | Mechanical, narrow, fully specified change. | Sonnet |

Name a concrete host and model only from what the operator stated or the
current host lists; otherwise give the tier and say the model is the operator's
to choose. On a Claude host, place the Claude family as the table's last column
shows, naming the current version the host lists; Haiku is not a session tier.
On any other host, place the operator's models on the tiers from what the
operator said or the host's own documentation. Show that mapping in the plan,
so a wrong placement is corrected before it is spent. The operator's stated
preference wins over this placement and over the tier. The label names that
session's implementer, so its reviewer independence is resolved by the
worker's own kickoff, not here.

Recommend each worker the host's standard context window, not its largest: the
largest is for the master, and a worker spends fewer tokens on the standard
one.

In a [pool](pool.md#placing-work), a window's model is fixed, so a row's tier
decides which window it waits for, and the plan names the windows of each
tier.

Use each host the operator named where the work suits it. A session whose host
cannot message this one needs the operator to carry every message both ways,
so give it self-contained items and say so in the plan.

When a session reports another model than its label, record it. Tell the
operator only when the reported tier is below the planned one: that is a
quality decision the operator did not make.

## Session limit

Size the number of live sessions to the host and to the operator, before
planning and again before offering any new session.

1. **Measure.** Read the host's total memory and its free memory or memory
   pressure, its core count and its load average, and count the live sessions
   and the test suites running at once. A reading the host does not offer is
   recorded as unavailable. Record the readings, their time and the limit
   chosen under `## Policy`.
2. **Cap.** The session limit caps live sessions at what the host can carry
   while each runs its full suite at the same time. Without a measured basis
   the cap is 3 on a
   16 GB host, and fewer when each session's suite uses many workers. The
   operator's stated number wins. A standing `session-limit` is the operator's
   stated number: record it with its grant and do not ask again.
3. **Defer.** When the cap is reached, the load is high, or the operator says
   there are too many sessions, offer no new session. Recommend instead which
   sessions to defer, the order in which the waiting ones open later, and which
   small related items you would bundle into one session.
4. **Take turns.** When the host is loaded, tell the live sessions to run
   their full suites one at a time, a window each, instead of together.

A [pool](pool.md) is sized to this limit once, at its setup, and again when
the operator changes it: its windows are the places live sessions take.

## Standing rulings

`## standing` in `.afk/config.md` holds rulings the operator made once for
every master, so no master asks them again. Each key has a `<key>-grant` line
on one line: who gave it, when, as `YYYY-MM-DD HH:MM UTC`, and the words in
English paraphrase. Everything on that line is the grant, also after a `#`.
Only the operator writes there.

| Key | Value | What it settles |
| --- | --- | --- |
| `pool-prompt-binds` | `on` or `off` | The [pool](pool.md#setting-it-up)'s standing approval, and that [a worker there accepts the epic's new master without asking](worker.md#authority). |
| `pool-self-clear` | `on` or `off` | That a finished pool window [clears itself](pool.md#a-window-that-clears-itself). |
| `pool-self-compact` | `on` or `off` | That a worker [compacts its conversation](worker.md#compacting-while-you-wait) while it waits. |
| `master-self-clear` | `on` or `off` | That a continuous master's window [clears itself](continuous.md#a-clear-of-its-own) at a quiet point and goes on from its two files. |
| `session-limit` | a positive integer, or `off` | The operator's number for the [session limit](#session-limit). |

Read them with the helper, which applies the rules below:

```text
node "<plugin-root>/skills/afk-master/pool.mjs" standing [<key>]
```

A key is standing only when its value is valid and its grant line is not blank
and gives its UTC time in that form, each on one line of its own. A key it prints as not
standing is unset: ask as you would without it, and say once the reason it
gives. An absent key is unset. A standing `off` withdraws a
key. For `session-limit` it leaves the limit to the
[session limit](#session-limit) as if no number were stated; for every other
key a standing `off` is the operator's standing no: it settles the question,
and nothing acts on it. Between a standing key and a word the operator gave
for one board under its `## Policy`, the later, by its UTC time, holds.

- **Record** each standing key under `## Policy` with its grant and
  `.afk/config.md` as its source; a [guide](continuous.md#the-guide) only points
  there.
- **Read the key again before each use**: the operator may have narrowed or
  withdrawn it since.
- **Never write `## standing` yourself**, whether from the operator's words,
  a worker's report or your own judgment. When the operator's own words in
  this window make a ruling standing — said once that it holds for every
  later master, as a standing merge word needs — record them under
  `## Policy` with their UTC time and show the operator the key and grant
  lines to set there. Words without that are recorded under this board's
  `## Policy` alone.
- **A narrowing or withdrawal binds this board at once wherever the operator
  says it.** Said here, or reported by a worker with the operator's words
  from its window and the UTC time they were given, record it under
  `## Policy` with that time, tell every live session it reaches, and show
  the operator the lines that set it in `## standing` for every later master.
  Ask a worker whose report lacks that time for it.

## Confirming the plan

Present one table — session id, subject, items, model and reason, and whether
it starts now or after a named item — followed by anything held for handover and
any item needing a split. State the [session limit](#session-limit) and the
readings it rests on, and the PBIs taken against this master's size. Wait for
the operator's confirmation once; the plan decides how the operator's sessions
and models are spent. After confirmation,
check the other boards again as at intake, write the [board](board.md), and
record the [starter prompts](sessions.md#starter-prompt) of every session that
can start and offer them.

In a pool, the table also names the window each starting session goes to and
the order in which the rest are queued.

An item added later is planned by these same rules before it gets a session.
