# Handover to the next master

Read when an item appears during the epic, when planning judges an item too
large, and when the epic ends. A long epic that keeps absorbing new work never
ends, and its master's context degrades with it.

## The holding list

An item goes on the list instead of into the current plan when:

- it was created or reported after the plan was confirmed;
- planning judged it too large for a session in this epic;
- the operator deferred it.

Each held item is a board row with status `handover`, no session, and a note
saying why it is held; it is also listed under `## Handover`. Post it marked as
going to the next master every time the board is posted, so nothing held is
mistaken for forgotten.

A worker's follow-up is a proposal. Creating a tracker item is outward-facing:
draft it for the operator to approve or create, and until it is tracked hold it
as a note with its source. A held item is started in this epic only when the
operator pulls it in, and then only after [planning](planning.md) it.

## The handover prompt

When the remaining rows are all `done` or `handover`, or the operator ends the
epic, and the list is not empty, write the prompt that starts the next master.
Show it in one fenced block and save it as `.afk/epics/<epic-id>/handover.md`.

```text
/afk-master

Items: <each held item, with its one-line reason for being held>
Order: <known dependencies between them, or none known>
Sizing: <what planning already learned about each>
Open decisions: <unanswered decisions with their ids, or none>
Policy last stated: <merge policy, CI mode, constraints, with their source>
History: <path of this epic's board>
```

Authority does not travel through the prompt. The next master takes the list as
its scope because the operator pasted it, restates it, and confirms its own
session plan. An empty list gets no prompt; say so in the final report.
