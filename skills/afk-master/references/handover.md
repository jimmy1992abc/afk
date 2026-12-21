# Handover to the next master

Read when an item appears during the epic, when planning judges an item too
large, when the epic ends, and when a continuous master hands over in place. A
long epic that keeps absorbing new work never ends, and its master's context
degrades with it.

## The holding list

An item is held instead of joining the current plan when:

- it was created or reported after the plan was confirmed;
- planning judged it too large for a session in this epic;
- the operator deferred it;
- it is a defect found in an accepted item after its session closed, which is
  a new row while the accepted row stays `done`;
- it never started, or its session was stopped or lost, when the operator
  [wrapped up](board.md#ending-the-epic).

Each held item is a board row with status `handover` and a note saying why it
is held. The rows are the list: every full-list post shows them, so nothing
held is mistaken for forgotten. Read a new item far enough to size it; the next master
plans from that. A [continuous](pool.md#a-continuous-master) master queues an
item the operator adds later instead of holding it.

A worker's follow-up is a proposal, and creating a tracker item is
outward-facing:

- **With a standing approval.** Where `## Policy` records, with its source,
  the operator's standing approval to open every follow-up as an Issue, open
  each one directly. Its title and body come from the worker's report and your
  own check against the code. It is then a row under its new id, triaged
  below; no `untracked` row waits for approval.
- **Otherwise** draft it for the operator to approve or create, and until it
  is tracked hold it as an `untracked` row naming its source.

Put each `untracked` row to the operator, under `## Needs operator`, at the
next [phase point](sessions.md#starter-prompt) at the latest, instead of
keeping it silently: an `untracked` row the operator has not been asked about
is a defect of the board.

### Triage

Give each follow-up one class when it is opened, and record the class at the
start of its row's note:

- **`fold`**: small and on the reporting session's own surface. Check its
  landing dependencies before the fold is approved, or before a standing
  approval covers it: one that needs that session's change, or any other change
  not yet landed, to land first is `next` and goes through
  [planning](planning.md#session-plan), which never gives a session an item
  that needs its own unlanded change. By default a fold joins that session
  after its current item, unless that session is at risk — in `rework`,
  waiting on a decision, or near the end of its context — and then it is
  `next`. Joining widens that session's scope, so it reaches the session
  only as an [approval](sessions.md#relaying-an-approval) the operator gave; a
  standing approval to fold follow-ups, recorded under `## Policy`, covers each
  one. Without one, the row is `blocked` on the operator's approval, asked
  under `## Needs operator` at the next [phase point](sessions.md#starter-prompt)
  at the latest, and it is `next` if the operator declines. Once approved, it
  is `blocked` on that session's current item until the session starts it.
  If that session ends first, the row becomes `next`. A `fold` row counts
  with the session it joins, not as a PBI of its own.
- **`next`**: a `handover` row for the next master.
- **`park`**: a `handover` row that waits on a named event or date, written in
  its note. It travels in the handover prompt but is not counted as held work.
  Neither the first items nor the drain slot take it until its event has
  happened or its date has passed, checked at [intake](planning.md#intake);
  then it is `next`.

A held item is started in this epic only when the operator pulls it in or the
[drain slot](planning.md#intake) takes it, and then only after
[planning](planning.md) it and within this master's
[size](planning.md#intake). A `next` follow-up opened once the drain slot is
spent, or past that size, stays a held row for the next master. A row given to
a next master is never pulled back: it has a master.

## The handover prompt

When the epic ends and any row is `handover` or anything is under
`## Due later`, write the prompt that starts the next master. Run the
[cleanup](board.md#cleanup) before writing the prompt, so the prompt carries
its result. Show it in one fenced block and save it as `handover.md` in the
epic directory. Leave out a row already given to a next master started early:
listing it again would plan it twice.

```text
/afk-master

Items: <each held item, with its one-line reason for being held>
Order: <known dependencies between them, and on changes not yet landed; or none known>
Sizing: <what planning already learned about each>
Open decisions: <unanswered decisions with their ids, or none>
Due later: <what accepted items still owe, each with when and its source; or none>
Policy last stated: <the board's policy section, with its sources; a delegated merge word written as not carried, and a standing one left to the Merge word line>
Merge word: <standing delegation to the master (source: <the operator's words, where and when they were given>); or not carried>
Backlog: <follow-ups opened, closed and held in this epic, and the total held>
Cleanup: <what the cleanup removed, and what it kept with the reason for each>
Pool: <each window with its address, model, key and state; or none>
History: <absolute path of this epic's board, and of each archive file>
```

Authority does not travel through the prompt, save a standing merge-word
delegation. The next master takes the held items and what is due later as its
scope because the operator pasted them, confirms each line of
`Policy last stated` with the operator before recording it, and confirms its
own session plan. A merge word the operator delegated to this master alone is
not the next master's until the operator restates it there. A standing
delegation is written on the `Merge word` line only, never in
`Policy last stated`, which would ask the operator to grant it again; the next
master records it under `## Policy` with its source without asking again.
Where the operator withdrew or narrowed it, the line carries it as the
operator last left it, and a withdrawn one is written as not carried.
Standing keys in `.afk/config.md` are not copied: the next master reads them
there at [intake](planning.md#intake), so `Policy last stated` leaves them out.

The `Backlog` line counts the follow-ups opened in this epic, how many of them
closed and how many are still held, and the total held: every `next` row the
prompt carries, whichever epic opened it. A `park` row is not counted as held.

With no `handover` row left to pass on and nothing due later there is no
prompt; say so in the final post. A standing merge-word delegation still
passes: the next master reads it from the boards at [intake](planning.md#intake).

## A next master before the epic ends

The operator may start the next master while this epic is still `active` and
give it rows. Only a row no session has started can move: a `blocked` row, a
`ready` row whose prompt the operator has not pasted, or a held row. A live
session never changes epics, and a row that waits on or shares files with a
change still unlanded here stays, because neither master hears what lands on
the other's board. On the operator's word, set each such row to
`handover`, its note naming the next master, tell the operator not to paste a
`ready` row's prompt, and emit the prompt for those rows alone. The next master
starts an epic of its own for them and never takes over this board. The rest
of the epic continues under this one. A standing merge word the operator later
withdraws or narrows here binds that master too: it reads this board's
`## Policy` before each `go`; see [Authority](../SKILL.md#authority).

## Handing over in place

A [continuous](pool.md#a-continuous-master) master is replaced in its own
window, so its address, which every worker's prompt names, does not change.
When a reload leaves a gap the board cannot close, or the operator asks:

1. Bring the board up to date, [archiving](board.md#archiving-the-board) it
   where it is due.
2. Stop the watcher and delete every scheduled job, since nothing shows either
   survives a `/clear`; record on the board what each wakeup was for and when
   it was due.
3. Save the take-over prompt as `handover.md` in the epic directory and show
   it in one fenced block:

   ```text
   /afk-master

   Take over: <epic-id>, board at <absolute path>, in this same window
   Why: <the reason for the handover>
   Merge word: <standing delegation to the master (source: <the operator's words, where and when they were given>); or not carried>
   ```

4. End the message with the operator's acts, as
   [posting the board](board.md#posting-the-board) shows them: `/clear` this
   window, then paste the prompt above.

The new master reloads the board, sets `master` to itself, records its own
key, arms the watcher, sets again each wakeup the board records, and handles
the markers that arrived meanwhile, its own window's among them. It takes the
epic over as [taking over](board.md#taking-over) says, save one step: the
address is unchanged, so live workers keep reporting to this address without a
choice in their windows. The merge word is the new master's only where it is
standing. The epic does not end: no cleanup and no close-window block.
