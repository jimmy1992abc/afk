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
is held. The rows are the list: every board post shows them, so nothing held is
mistaken for forgotten. Read a new item far enough to size it; the next master
plans from that.

A worker's follow-up is a proposal. Creating a tracker item is outward-facing:
draft it for the operator to approve or create, and until it is tracked hold it
as an `untracked` row naming its source. A held item is started in this epic
only when the operator pulls it in, and then only after
[planning](planning.md) it. A row another board holds is never pulled back: it
has a master.

## The handover prompt

When the epic ends and any row is `handover` or anything is under
`## Due later`, write the prompt that starts the next master. Show it in one
fenced block and save it as `handover.md` in your directory. Read every other
board first and leave out, with a note, a held item another board holds in a
status other than `handover`: it is finished or has a master, and listing it
again would plan it twice. A row this board already gave to a next master is
carried only when no other board holds it at all, because then nobody else
will plan it.

```text
/afk-master

Items: <each held item, with its one-line reason for being held>
Unfinished runs: <each run a closed or lost session left unfinished, read from the run ledgers: run-id, the held items it covers, branch, open change, the stops and decisions that bind it; or none>
Order: <known dependencies between them, and on changes not yet landed; or none known>
Sizing: <what planning already learned about each>
Open decisions: <unanswered decisions with their ids, or none>
Due later: <what accepted items still owe, each with when and its source; or none>
Policy last stated: <the board's policy section, with its sources; a delegated merge word written as not carried>
History: <absolute path of this epic's directory>
```

Authority does not travel through the prompt. The next master takes the held
items and what is due later as its scope because the operator pasted them,
restates them, claims an epic of its own and confirms its own session plan. It
records what is due later under its own `## Due later` and verifies each when
it falls due, as [acceptance](acceptance.md) verifies a report. `Policy last
stated` is what the operator told this master: the next master confirms each
line with the operator before recording it. A merge word the operator
delegated to this master is not the next master's: the operator restates it
there before any prompt names that master as giving it.

`Unfinished runs` lists only a run no open session holds, and is built from
the run ledgers that record this epic's sessions, because a report can lag
them. The items of one
run get one session in the next epic, whose prompt carries that run on its
`Continues` line and the decisions that bind it on its `Decided` line; the
session takes up the run, never the master. With no `handover` row left to
pass on and nothing due later there is no prompt; say so in the final post.

## A next master before the epic ends

The operator may start the next master while this epic is still `active` and
give it rows. Only a row no session ever worked, and that no unfinished run's
scope covers, can move: a `blocked` row, a `ready` row once its session is
[withdrawn](sessions.md#withdrawing-a-session), or a held row that never
started. A live session never changes epics, and a row a run covers stays here
until the epic ends, because that run travels in one handover prompt with
every item it covers.

A row that blocks, waits on or shares files with a row staying on this board
whose change has not both landed and been accepted does not move early:
neither master is woken by what happens on the other's board.

On the operator's word, set each such row to `handover`, its note naming the
next master, then emit the prompt for those rows alone. The next master claims
an epic of its own for them and never takes over this board. A row has one
master at a time: it is `handover` here before the prompt that gives it away
exists. The rest of the epic continues under this one.
