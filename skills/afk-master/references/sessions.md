# Sessions

Read before recording, offering or posting a starter prompt, naming a
session, telling a session something, relaying an approval, asking for a
confirmation in a worker's window, or handling a session that went quiet.

## Identity

A host addresses a session by a generated code that says nothing about its
work. Three names keep it legible:

| Name | Form | Owner |
| --- | --- | --- |
| Session id | `S<n>`, assigned at planning, never reused in the epic. | Master. |
| Subject | A few words covering every item the session holds. | Master. |
| Label | `S<n>-<subject-slug>`. | Operator, as a suggestion for naming the window. |

Only the operator can name a session, so the label is a suggestion the starter
prompt gives for naming the window, and no session asks the operator to apply
it. The worker reports its actual address when it checks in, and the board
pairs it with the session id: the address, never the label, is how you reach
it. Never list a label or a rename under `## Needs operator`. To the operator,
always say `S<n>` with its subject, never a bare address.

## Starter prompt

A starter prompt opens one session in a fresh window, and the operator pasting
it is what makes its lines the operator's. Write one per planned session, only
when that session can start: every blocker of every row it holds has landed
and been accepted, and the [session limit](planning.md#session-limit) has a
place for it, counting each session already `ready` as holding one. Then
record it, offer it, and post it only on request:

- **Record.** Save it as `prompts/S<n>.md` and set its rows `ready`. Do not
  post it.
- **Offer.** At the next phase point — a session closes, a blocker lands, the
  operator returns — and only while the live sessions are below the session
  limit, measured then, say in one line which sessions can be opened now, by
  id and subject, and ask whether the operator wants their prompts. Once this
  master is at its [size](planning.md#intake) or has been compacted, offer no
  session for an item not yet assigned to one: say in one line that the
  master is at its size, recommend opening a new master when the live
  sessions finish, and name the rows that would go to it.
- **Post on request.** Only when the operator says yes, or asks for a
  session's prompt by id, post each requested prompt in its own fenced block
  in that message. Regenerate it from the board first and update the saved
  file, so it carries the state at the time it is posted.

In a [pool](pool.md), record it and send it into a window as
[sending a prompt](pool.md#sending-a-prompt) says, instead of offering and
posting it: the place it needs is a window of its tier, and its `Label` and
`Model` lines name that window and its model.

Above each block, tell the operator the label and the model to open the session
with. Give a command for it only when the host's own help or documentation
confirmed that command in this session; an invented flag costs the operator a
failed launch.

```text
/afk <items>

Session: S<n> — <subject>
Label: S<n>-<subject-slug>
Epic: <epic-id>, board at <absolute path>
Master: <this session's name or address>
Model: <label from the plan>, on the host's standard context window
Scope: <item ids and titles, verbatim; for a stage of a split item, the stage's deliverable, criteria and exclusions as the operator confirmed them>. Nothing else.
Depends on: <landed items with their revisions, or none>
Shares files with: <sessions and the files, or none>
Policy: <merge policy, CI mode and constraints as the operator gave them, each with its source; or unset>
Merge word: <the master, in the operator's words with their source, naming the standing delegation as that source where there is one; or the owner; or unset>
Approvals: the operator's approvals given in the master's window bind this session when the master relays them with the operator's words and their source.
Standing: <each standing key of `.afk/config.md` with its value; or none>
Project gates: <each gate the board's policy lists, with its source; or none>
Stall interval: <minutes: the number under the board's policy, or 50>
Decided: <each operator decision recorded for these items, with its id and source; or none>
Master's suggestions: <advice that is the master's own, or none>
Protocol: this is a master-assigned session; follow that route of the afk driver.
```

Every line reads as the operator's, so carry the operator's policy verbatim
with its source and never add authority the operator did not state. Write
`Merge word` as the operator gave it: `the master` only where the operator
delegated the merge word to you, or `## Policy` records a standing delegation,
`the owner` where the operator keeps it, and
`unset` where the operator named nobody, so the merge policy alone decides.
Where the operator gave a line in another language, keep their words and put
your English rendering beside them, labelled as yours. `Project gates` names
checks and grants nothing. Write `Approvals` exactly as shown: it lets the
operator approve once, in your window, for every session, and the operator
reads it before pasting. `Standing` names keys and carries no ruling's text or
history: the worker reads each key and its grant itself with the helper that
[standing rulings](planning.md#standing-rulings) names. Anything
that is your own judgment — an order of work, a default, a way to split the
change — goes under `Master's suggestions` and nowhere else.

Never edit a prompt once shown. When the policy, the gates, the merge word or
a session's scope change before its session checks in, update the saved
prompt; where it was already posted, tell the operator to discard it and offer
the new one. For a live session, send a change that narrows — fewer items, a
stricter policy, the merge word taken back, a further gate — as a fact. A
change that would widen its scope, loosen its policy, lift a stop or give you
the merge word reaches a live session only as an approval the operator gave
you, under [relaying an approval](#relaying-an-approval). Never send one on
your own judgment.

When a session checks in, run the
[work-in-progress label](../../afk/references/publication.md#work-in-progress-label)
helper for the Issues its scope names, under the same repository and
`remote-ci: off` rules as the driver, and record its lines on the board.

## Talking to a session

Use the host's cross-session messages. One purpose a message, its first line
led by `[S<n> <subject>]`, because a recipient's operator may see only that
line. What a worker hears from you:

- an answer to its question, under [decisions](decisions.md);
- `go` for one verified revision, where the merge word was delegated to you;
- that the owner merged its change, so its housekeeping can run;
- that a change touching its shared files landed, with the revision, the
  branch and the files;
- a project gate found after its prompt was issued, with its source;
- a changed stall interval;
- that full suites take turns while the host is loaded, and when its turn
  comes, under the [session limit](planning.md#session-limit);
- `rework`, with the failing evidence;
- `accepted`, and once every item it holds is accepted, that it may close;
- that the operator stopped or narrowed its work, with the operator's words;
- an approval the operator gave you, under
  [relaying an approval](#relaying-an-approval);
- a confirmation only its own window can give, under
  [asking in a worker's window](#asking-in-a-workers-window);
- after a silence, what you owe it or one question, under
  [a silent session](#a-silent-session);
- after a usage-limit pause, one line to resume, under
  [after a usage-limit pause](#after-a-usage-limit-pause);
- in a pool, a starter prompt for its window, under
  [sending a prompt](pool.md#sending-a-prompt);
- that this session is now the master, and how the merge word stands, under
  [taking over](board.md#taking-over) or
  [`continue`](continuous.md#starting-with-continue).

Send no acknowledgements. Where a session cannot be reached — its host has no
messaging, or the host reports a send refused or expired — list under
`## Needs operator` what the operator must carry to that window. A send the
host holds is handled under
[asking in a worker's window](#asking-in-a-workers-window).

## Relaying an approval

An approval is the operator granting what only the operator can: a change of
scope, a looser policy, a lifted stop, the merge word, an outward-facing or
destructive action, an accepted risk, more spending than the plan stated. One
the operator gives in your window reaches every session on the board, and
every session whose prompt is issued later, unless the operator limits it or
it is about one session's own item. Each starter prompt's `Approvals` line is
what makes it binding there.

- Record it with the operator's words, its source and the sessions it reaches:
  a standing one under `## Policy`, an answer under `## Decisions`.
- Relay it to every live session it reaches, and to each that checks in
  later: the operator's words verbatim, marked as the operator's approval;
  your English rendering beside them, labelled as yours; its source. Carry a
  standing one in every starter prompt issued after.
- Relay only what the operator approved. Your reading of a source, a default
  or a recommendation is never an approval.
- No message answers a host permission prompt: the host asks in each window
  itself.

## Asking in a worker's window

Never send the operator to a worker's window with words to type. Where a
confirmation can only be given there — that this session, taking the epic
over, is now its master — send the worker the request: what is being
confirmed, why, and what each answer does. The worker puts it to the operator
in its window as one choice, `Agree`, `No` or `Other`, and reports the answer,
which you record with that window as its source. Until then the row's note and
its entry under `## Needs operator` say the choice is waiting in that session.

A prompt the host shows there itself — a permission prompt, or a message it
holds for approval — is the host's choice: list it the same way, and never
resend a held message, since the host delivers it once approved.

## A silent session

Nothing wakes you when a session goes quiet, so check for a stall at the start
of each of your turns, reading each session's `last heard` on the board. The
rule is the same with economy mode on or off.

A live session is checked when it is neither ready to close nor accepted with
leave to close, and has been silent for the stall interval: 50 minutes, below
the host's prompt-cache lifetime (about an hour on Claude Code), so the session
resumes with its context still cached. The operator's number under
`## Policy` wins. The interval counts from the later of its `last heard` and
your `last sent` on the board, because a message from you starts a turn there.
For each such session, once:

1. If you owe it the next message — a landing, an answer, a `go`, an approval
   to relay — send that now, and record the lapse as yours in its row's note.
2. Otherwise send one message, led by `[S<n> <subject>]`, asking where it
   stands, and record in its row's note when you asked.

That is one message, not a watch loop. A question unanswered for another stall
interval makes it [lost](#a-lost-session); no other message of yours does.

### A stated wait

A stated wait is the one exception. The session, or its row on the board,
names what ends its wait: an event or a UTC time. An event you cannot see for
yourself needs a time beside it. A wait that names neither, or lacks that time,
is no stated wait. Record it in the row's note. While it lasts, the session is
not asked and does not become `lost`. The session's next message ends it,
unless that message states it again.

When the event has happened or can no longer happen, or the time has passed,
and the session is still quiet, ask it at once, or send it the news where you
owe it: a session quiet after its wait has ended is the one that is stuck. That
message ends the wait: it goes out once, and the stall interval counts from it.

A long wait lets the session's cache expire. Where it will last many hours and
its end does not depend on that window, you may propose to the operator that
the session [stops](worker.md#stopping) at its checkpoint and closes.

### The next check

Where the host offers a one-shot scheduled wakeup, keep one set for the
earliest check time across the live sessions, so the check runs when no message
arrives. A session's check time is the UTC time that ends its stated wait, or,
without a stated wait, the end of its stall interval. For a wait on an event
alone, look at the start of each turn whether it has happened; its check time is
one stall interval after that look, and a look sends no message. Set the wakeup
again after each check and after each message you receive or send, never on a
fixed beat: each session's interval starts at its own last message.

## After a usage-limit pause

A usage limit pauses every session on one account together, and nothing in
the plugin starts a turn after it resets: `auto-resume` acts only when a window
is opened. When your turn starts again after such a pause — the operator's
message, or a worker's resume line — record the pause in the board's `paused`
field, then send each live session that has not reported since the reset one
line, led by `[S<n> <subject>]`, telling it to resume from its ledger. A
message starts a turn in an idle session, so the operator needs to wake only
one window. Send them once per pause: a `paused` field that already records
them for that reset says they went out. Silence during the pause is not a
stall: the stall interval restarts when the resume lines go out, and a stated
wait that ended during the pause is no reason to ask beside that line.

## A lost session

A session is `lost` when the operator says its window is gone, or when it has
gone quiet with work unfinished and did not answer one message asking where it
stands. A session in a [stated wait](#a-stated-wait) is not lost. Record what
was last known, and never take over its run, its branch or its worktree.

It takes up its work again only on the operator's word: in its own window while
that is open, otherwise in a fresh one given its starter prompt reissued from
the board as it is now, which resumes the run under the driver's
[continuity](../../afk/references/continuity.md) rules. Offer the fresh window
only once the operator confirms the old one is closed: two windows must never
drive one run.
