# Sessions

Read before issuing a starter prompt, naming a session, writing orders, sending
a nudge, or handling a session that went quiet.

## Identity

A host addresses a session by a generated code that says nothing about its
work. Three names keep it legible:

| Name | Form | Owner |
| --- | --- | --- |
| Session id | `S<n>`, assigned at planning, never reused in the epic. | Master. |
| Subject | A few words covering every item the session holds. | Master. |
| Label | `S<n>-<subject-slug>`. | Operator applies it as the session's name. |

Only the operator can name a session, so the starter prompt asks for the label.
A session is its epic and its id, and is found at its directory `S<n>/`. Its
address is only where a nudge is sent: read it from the report, and repeat it
in the `## Sessions` row so the operator can match a window to its subject.

To the operator, always say `S<n>` with its subject. Never a bare address.

## Starter prompt

A starter prompt opens one session in a fresh window, and the operator pasting
it is what makes its lines the operator's. Issue one per planned session, only
when that session can start: every blocker of every row it holds has landed
and been accepted, and the session limit has room. A blocked session's prompt
is written when its blocker has landed, so it carries the landed state. Show each prompt in one fenced
block for pasting, save it as `prompts/S<n>.md`, and create that session's
orders file in the same turn.

Above the block, tell the operator the label and the model to open the session
with. Give a command for it only when the host's own help or documentation
confirmed that command in this session; an invented flag costs the operator a
failed launch.

```text
/afk <items>

Session: S<n> — <subject>
Label: S<n>-<subject-slug>
Epic: <epic-id> at <absolute path of the epic directory>
Model: <label from the plan>
Scope: <item ids and titles, verbatim; for a stage of a split item, the stage's deliverable, criteria and exclusions as the operator confirmed them>. Nothing else.
Depends on: <landed items with their revisions, or none>
Shares files with: <sessions and the files, or none>
Policy: <merge policy, CI mode and constraints as the operator gave them, each with its source; a value the operator left unset is written unset>
Merge word: <master <epic-id>/M<k>, in the operator's words with their source; or the owner; or unset>
Project gates: <each gate the board's policy lists, with its source; or none>
Decided: <each operator decision recorded for these items that binds the session, with its id and source; or none>
Master's suggestions: <advice that is the master's own, or none>
Continues: <the run-id this session takes up; only for a session that continues an earlier run>
Protocol: this is a master-assigned session; follow that route of the afk driver.
```

Every line reads as the operator's, so carry the operator's policy verbatim
with its source and never add authority the operator did not state. Write
`Merge word` as the operator gave it: your own directory only where the
operator delegated the merge word to you; the owner where the operator keeps
it or delegated it to any other master; and `unset` only where the operator
named nobody, so the merge policy alone decides. Write the prompt in English;
where the operator gave a line in another language, keep their words and put
your English rendering beside them, labelled as yours. `Project gates` names
checks and grants nothing. Anything that is your own judgment — an order of
work, a default, a way to split the change — goes under `Master's suggestions`
and nowhere else. How many sessions may run at once is the master's concern
and stays out. Build every prompt from the board as it is now, never from an
earlier prompt.

A prompt is never edited once shown, and a live session never receives a
second one. When the policy, the gates, the merge word or a session's scope
change:

- For a `ready` session, [withdraw](#withdrawing-a-session) it and issue the
  work under a new id, so the earlier copy starts nothing if pasted.
- For a live session, a change that narrows is an [order](#orders): fewer
  items, a stricter policy or a merge word the operator takes back under
  `## Stop`, a further gate under `## Gates`. A change that would add to its
  scope, loosen its policy, lift a stop or give a master the merge word is
  never an order: list under `## Needs operator` the words the operator should
  say in its window, exactly as they should be said.

## Withdrawing a session

To retire a session nobody has opened, claim its directory yourself: create
`S<n>/` and write a report whose `state` is `withdrawn`. A prompt pasted later
then finds the session taken and starts no work. Creation failing means the
directory exists: read its report. One that says `withdrawn` is already
retired. Any other means a session opened it first: it is live, and is stopped
or left to finish like any other.

## Orders

`orders/S<n>.md` is everything you have to tell that session, as it stands
now. Rewrite it whole; never append a history.

| Field | Content |
| --- | --- |
| `epic` | The epic id. |
| `session` | `S<n>`. |
| `master` | Your directory, `M<k>`. |
| `rev` | A counter raised on every write. |
| `read-report` | The `rev` of the report this was written against, or `none`. |
| `updated` | UTC timestamp of the write. |

Then these sections, in order, each `- None` when empty:

| Section | Holds |
| --- | --- |
| `## Stop` | What the operator paused, ended or narrowed, each with its source and the time it was given: the whole session, or what stops by name. |
| `## Answers` | One entry per question id, under [decisions](decisions.md). |
| `## Verdicts` | One current verdict per item, from the table below, naming its revision and, for a `go`, the branch the change targeted when it was verified. |
| `## Landed` | Each landed change that touches files this session shares: the revision, the branch it landed on and the files. |
| `## Gates` | Each project gate found after this session's prompt was issued, with its source. |
| `## Close` | `yes` once every item the session holds is accepted, or is held at a checkpoint its report shows; `no` again as soon as a report shows an item that is neither. |
| `## Master's suggestions` | Advice that is your own. |

| Verdict | Written when |
| --- | --- |
| `go` | [Acceptance](acceptance.md) passed on an item whose report awaits it, under a merge word the operator delegated to you. |
| `merged` | The owner merged a change the session left open; housekeeping can run. |
| `rework` | Acceptance failed; carries the command, the revision and the output locator. |
| `accepted` | Acceptance passed on an item its report shows done. |

A verdict stands only for the revision it names — the change's head while it
is open, the landed revision once it has landed — and a report that shows
another for that item has outrun it.

A narrowing the operator gives — nobody merges, leave everything open, the
merge word taken back — goes under `## Stop` of every live session it covers
at once, and every `go` it overtakes is removed in the same write. A stop is
lifted only by the operator in that session's window; removing its entry lifts
nothing, so list the words under `## Needs operator` and keep the entry until
the report shows it lifted.

## Nudges

After a write the session must act on, send one message to the address its
report gives:

```text
[<epic-id> S<n> <subject>] read orders r<rev>
```

A nudge carries no state and no instruction, and nothing is ever acted on from
one: its reader opens its own file and acts on what stands there. Send one for
each `rev` and no acknowledgements. The report's `read-orders` shows what the
session has read, and a row waits on an order until that field reaches the
order's `rev`; until then its note says which order the session has yet to
read, so a stall shows in the post the operator already sees. To ask a silent
session where it stands, nudge it once; a session answers every nudge with a
report.

Where a nudge cannot arrive — the host reports the send held, refused or
expired, the report gives no address, or a host has no peer messaging — list
under `## Needs operator` that the session's window needs the words
`read your orders`, and remove the entry when `read-orders` catches up. Do the
same for an order a report has not caught up with by your next turn. Never
resend a held message: the host delivers it once approved. Silence is never
agreement and never completion.

## A lost or stopped session

A session is `lost` when the operator says its window is gone, or when its
report shows work in progress, its run's heartbeat is stale under the
[continuity](../../afk/references/continuity.md) rules, and one nudge brought
no new report. A session that only waits is not lost: its report says what it
waits on. Record what its report last showed. Do not take over its run, its
branch or its directory.

A lost or stopped session takes up its work again only on the operator's word:
in its own window while that is open, otherwise in a fresh one. A silent
session may still be in the middle of a command, so reissue its work only once
the operator confirms its window is closed, or its report shows a checkpoint.
A fresh window is a new session, because a session directory has one window
for its whole life:

- Make the old id unusable first. Where no session ever claimed it,
  [withdraw](#withdrawing-a-session) it, so its prompt starts nothing if
  pasted later. Where one did, rewrite its orders with the whole session under
  `## Stop` and no verdicts, so a window that wakes late does nothing.
- Issue every unfinished item the old session held, together, under one new
  id, and move those rows to it.
- Put on the new prompt's `Continues` line the run whose ledger records the
  old session — active, or `complete` for an item in rework — read from the
  run ledgers because a report can lag them; where none does, the run the old
  session's own prompt named. With no such run, the prompt carries no such
  line.

A run goes on one prompt's `Continues` line at a time, never while an open
session still holds it, and its items never go to two sessions: two windows
must never drive one run. A prompt that can no longer start, because its
session was withdrawn or lost, frees the run for the next one. Should two
sessions ever take up one run, the later one holds it: the earlier finds the
other in the run's ledger when it wakes, and stops.

A session whose every row is `done` is never `lost`: confirm with the operator
that its window is closed.
