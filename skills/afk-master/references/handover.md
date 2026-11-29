# Handover to the next master

Read when an item appears during the epic, when planning judges an item too
large, and when the epic ends. A long epic that keeps absorbing new work never
ends, and its master's context degrades with it.

## The holding list

An item is held instead of joining the current plan when:

- it was created or reported after the plan was confirmed;
- planning judged it too large for a session in this epic;
- the operator deferred it;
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

When the epic ends and any row is `handover`, write the prompt that starts the
next master. Show it in one fenced block and save it as
`.afk/epics/<epic-id>/handover.md`.

```text
/afk-master

Items: <each held item, with its one-line reason for being held>
In flight: <each handed-over session: board id, subject, address, open change, binding decisions; or none>
Order: <known dependencies between them, or none known>
Sizing: <what planning already learned about each>
Open decisions: <unanswered decisions with their ids, or none>
Policy last stated: <the board's policy section, with its sources>
History: <absolute path of this epic's board>
```

Authority does not travel through the prompt. The next master takes the list as
its scope because the operator pasted it, restates it, and confirms its own
session plan. It adopts a session listed in flight by sending it `MASTER`.
With no `handover` row there is no prompt; say so in the final post.
