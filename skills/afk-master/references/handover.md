# Handover to the next master

Read when an item appears during the epic, when planning judges an item too
large, and when the epic ends. A long epic that keeps absorbing new work never
ends, and its master's context degrades with it.

## The holding list

An item is held instead of joining the current plan when:

- it was created or reported after the plan was confirmed;
- planning judged it too large for a session in this epic;
- the operator deferred it;
- it is a defect found in an accepted item after its session was released,
  which is a new row while the accepted row stays `done`;
- it never started, or its session was handed over or stopped, when the
  operator [wrapped up](board.md#ending-the-epic).

Each held item is a board row with status `handover` and a note saying why it
is held. The rows are the list: every board post shows them, so nothing held is
mistaken for forgotten. Read a new item far enough to size it; the next master
plans from that.

A worker's follow-up is a proposal. Creating a tracker item is outward-facing:
draft it for the operator to approve or create, and until it is tracked hold it
as an `untracked` row naming its source. A held item is started in this epic
only when the operator pulls it in, and then only after
[planning](planning.md) it.

## The handover prompt

When the epic ends and any row is `handover` or anything is under
`## Due later`, write the prompt that starts the next master. Show it in one fenced block and save it as
`.afk/epics/<epic-id>/handover.md`. Leave out a row already given to a next
master started early: it has a master, and listing it again would plan it
twice. For the same reason reread every other board first and leave out, with
a note, a held item another board holds in a status other than `handover`.

```text
/afk-master

Items: <each held item, with its one-line reason for being held>
In flight: <each handed-over, lost or stopped session: board id, subject, address, run-id, path of its saved block, open change, binding decisions; or none>
Order: <known dependencies between them, or none known>
Sizing: <what planning already learned about each>
Open decisions: <unanswered decisions with their ids, or none>
Due later: <what accepted items still owe, each with when and its source; or none>
Policy last stated: <the board's policy section, with its sources>
History: <absolute path of this epic's board>
```

Authority does not travel through the prompt. The next master takes the held
items and what is due later as its scope because the operator pasted them,
restates them, and confirms its own session plan. It records what is due later
under its own `## Due later` and verifies each when it falls due, as
[acceptance](acceptance.md) verifies a report. A merge word the operator
delegated to this master is not the next master's: the operator restates it
there, and it reaches a session only in a
[session block](sessions.md#starter-prompt), so the next master sends no `GO`
to a session before a block carrying that restatement was pasted there and the
session checked in. It adopts a session listed in flight by recording it under
`## Sessions` on its own board and giving the operator an update block for
that session's window, built from its saved block and listed under
`## Needs operator`; a session changes master on nothing else. A lost or
stopped session is adopted the same way under its own board id and gets a
resume block instead, because its run answers only to that id. With no `handover` row left to pass on and nothing due
later there is no prompt; say so in the final post.

## A next master before the epic ends

The operator may start the next master while this epic is still `active` and
give it rows. A live session moves with every row it holds, or none of them
move, because a session has one master. An unlanded dependency
moves whole: a row moves with every unlanded row it blocks, is blocked by or
shares files with, or waits until they land, since neither master hears of a
landing on the other's board and a worker hears `LANDED` only from its own
master. On the operator's word, emit the prompt for
those rows alone; the next master claims an epic of its own for them and does
not take over this board.
Each becomes `handover` here, its note naming the next master, and the next
master adopts a session one of them holds by an update block, as at the
epic's end. A row has one master at a time: a report that still reaches this
master for such a row goes under `## Needs operator`, not into the row. The
rest of the epic continues under this one.
