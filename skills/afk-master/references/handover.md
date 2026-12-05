# Handover to the next master

Read when an item appears during the epic, when planning judges an item too
large, and when the epic ends. A long epic that keeps absorbing new work never
ends, and its master's context degrades with it.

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
plans from that.

A worker's follow-up is a proposal, and creating a tracker item is
outward-facing:

- **With a standing approval.** Where `## Policy` records, with its source,
  the operator's standing approval to open every follow-up as an Issue, open
  each one directly. Its title and body come from the worker's report and your
  own check against the code. It is then a held row under its new id; no
  `untracked` row waits for approval.
- **Otherwise** draft it for the operator to approve or create, and until it
  is tracked hold it as an `untracked` row naming its source.

Put each `untracked` row to the operator, under `## Needs operator`, at the
next [phase point](sessions.md#starter-prompt) at the latest, instead of
keeping it silently: an `untracked` row the operator has not been asked about
is a defect of the board.

A held item is started in this epic only when the operator pulls it in, and
then only after [planning](planning.md) it and within this master's
[size](planning.md#intake). A follow-up opened past that size stays a held row
for the next master. A row given to a next master is never pulled back: it has
a master.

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
Policy last stated: <the board's policy section, with its sources; a delegated merge word written as not carried>
Cleanup: <what the cleanup removed, and what it kept with the reason for each>
History: <absolute path of this epic's board>
```

Authority does not travel through the prompt. The next master takes the held
items and what is due later as its scope because the operator pasted them,
confirms each line of `Policy last stated` with the operator before recording
it, and confirms its own session plan. A merge word the operator delegated to
this master is not the next master's until the operator restates it there.
With no `handover` row left to pass on and nothing due later there is no
prompt; say so in the final post.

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
of the epic continues under this one.
