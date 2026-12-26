# Stall rule with one exception, and a session table

Issues #76 and #78. Text only: the rules are level 3 doctrine for the master and
its workers.

## Contract

- `sessions.md` alone holds the stall rule, its exception (a stated wait), the
  end of that exception and the wakeup rule. `economy.md`, `worker.md` and
  `pool.md` point to it.
- A stated wait names the event or the UTC time that ends it. An event the
  master cannot see for itself, or that no message brings it, needs a time
  beside it.
- A check time exists for every live session except one that waits for an event
  alone; that one is looked at in each turn.
- `board.md` holds the session table: Session, Topic, Model, Progress. It is
  posted when a session finishes and when the operator asks. With economy off it
  stands above the full list; with economy on it takes the task list's place.

## Choices

- The interval after a question counts from the question, so an asked session
  does not hold the earliest check time in the past.
- Economy mode loses its own stall exception: the general one covers a long step
  with a stated end, and two exceptions would drift apart.
- The table keeps the four columns of the Issue. What a waiting session waits
  for stands in Progress, so a row reads as one clause.

## Validation

Doc tests pin the rule in `sessions.md`, its absence from the economy lists, the
pointers in `worker.md` and `pool.md`, and the agreement of `board.md`,
`acceptance.md` and `economy.md` on the table.
