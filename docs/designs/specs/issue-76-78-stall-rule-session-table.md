# Stall rule with one exception, and a session table

Issues #76 and #78. Text only: the rules are level 3 doctrine for the master and
its workers.

## Contract

- `sessions.md` alone holds the stall rule, its exception (a stated wait), the
  end of that exception and the wakeup rule. `economy.md`, `worker.md` and
  `pool.md` point to it.
- A stated wait names the event or the UTC time that ends it. An event the
  master cannot see for itself needs a time beside it; without one the session
  is asked like any other.
- A check time exists for every live session. For one that waits for an event the
  master can see, it is one stall interval after the last look at that event, and
  a look asks nothing, so a master without a pool watcher still notices the event.
- The message that follows the end of a wait goes out once and ends the wait.
- Only an unanswered question makes a session `lost`.
- `board.md` holds the session table: Session, Topic, Model, Progress. It is
  posted when a session finishes and when the operator asks. With economy off it
  stands above the full list; with economy on it takes the task list's place.

## Choices

- The interval counts from the later of the session's last message and the
  master's (`last sent`), so an answer, a resume line or a question never leaves
  a check time in the past, and a compacted master still knows when it wrote.
- A long wait is closed only on the operator's word, because a stop is theirs.
- Economy mode loses its own stall exception: the general one covers a long step
  with a stated end, and two exceptions would drift apart.
- The table keeps the four columns of the Issue. What a waiting session waits
  for stands in Progress, so a row reads as one clause.

## Validation

Doc tests pin the rule in `sessions.md`, its absence from the economy lists, the
pointers in `worker.md` and `pool.md`, and the agreement of `board.md`,
`acceptance.md` and `economy.md` on the table.
