# One reader for standing rulings, and gate rulings a master never writes

Issue #68, the part 1.5.0 left open, and #74 item 5.

## Contract

- `lib/standing.mjs` is the only reader of `## standing`. A key stands with a
  valid value and a grant line that gives a UTC time not in the future, each on
  one line of its own. Two lines of one key stand for nothing: the first would
  win in silence, also over a withdrawal written below it.
- `pool.mjs standing [<key>]` prints the result. The master reads the keys with
  it, and the worker's check-in accepts `pool-prompt-binds` only through it.
- `acceptance.md` holds the gate rulings. The keys are read only. A use is one
  row under `## Decisions` and takes effect only inside the master's `go`.

## The findings against the first design

Reviews of #73 refused the gate keys in three passes. All findings share one
cause: a decision that outlived what it was made on.

| Finding | Rule | Check |
| --- | --- | --- |
| A fallback reviewer could ratify | The pass comes from the role to which the profile gave that family as its preferred reviewer | rule test |
| Withdrawal, and binding to a head | Right before the `go`: same ruling id, same head, still covered, no later word on any board | rule test; the helper prints no id for a key that does not stand |
| A sign-off commit kept the decision | It is a new head; the master reads the change and adds a row | rule test |
| Every recorded id made a head that needed another | The tracked file cites the first id only; later rows live on the board | rule test |
| A changed grant kept old decisions | The row carries the ruling id, a digest of key, value and grant line | unit test of the id |

A worker that may merge by its own policy cannot use a ruling: it has no `go`.

## Not built

- Writing `## standing` from a master. Three passes found P1s there; only the
  operator writes it.
- A helper that checks a row against a head. The row is a line of the board's
  prose table, and the `go` that uses it already names the head.

## Levels

What stands is level 2, inside the helper. That a master asks it, and that a
worker waits for the `go`, is level 3.
