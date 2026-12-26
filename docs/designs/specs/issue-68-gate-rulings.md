# Gate rulings a master never writes

Issue #68, the three gate keys.

## Contract

- `gate-ratifies`, `gate-waiver` and `waiver-classes` are off unless the
  operator sets the key and its grant line. A master reads them and never writes
  them.
- A use is one row under `## Decisions` for one head. It takes effect only
  inside the master's `go` for that head, so it needs a delegated merge word.
- The row carries the id `pool.mjs standing <key>` prints. The id is a digest of
  the whole section `## standing` as written.

## The known findings

Reviews of #73 refused the first design in three passes, and the review of #85
the second one. All findings share one cause: a decision that outlived what it
was made on.

| Finding | Rule | Check |
| --- | --- | --- |
| A fallback reviewer could ratify | The key's family is the one the profile prefers for that role, and the one that reviewed | rule test |
| Withdrawal, and binding to a head | Right before the `go`: same id, same head, still covered, no later word of the operator on any board | rule test; a key that does not stand has no id |
| A sign-off commit kept the decision | It is a new head; the master reads the change and adds a row | rule test |
| Every recorded id made a head that needed another | The tracked file cites the first id only; later rows live on the board | rule test |
| A changed grant kept old decisions | The id changes | unit test |
| A narrowing after a `#` did not change the id | The id covers the section as written: a comment, a second line and every other key too | unit test |

## Why the id covers the whole section

A narrowing can stand where a line reader does not look: behind a `#`, on a
second line, in a comment. A finer id would have to know every such place. The
price is small: a change of any other key spends the open rows, and each is
written again after one more look.

The id says that something changed, not what. So the master also reads the
section itself, once before it writes a row.

## Decided

- **A true finding on the change's own new lines is never waived, whatever its
  class.** The Issue says both that and that a project may name a class such as
  a missing switch on a change that needs none. The narrower sentence holds:
  such a finding is waived only where the master verified it as false.
- **The session's own review roles are not covered.** Their findings have
  dispositions of their own under the driver.
- **A worker that may merge by its own policy cannot use a ruling**: it has no
  `go`.

## Limits

- The check stands right before the `go`. A key the operator changes after it
  does not reach that `go`; a stop said in any window does.
- The digest is short and guards against forgetting, not against forgery: who
  can write the section can write the board.

## Not built

- Writing `## standing` from a master. Three passes on #73 found P1s there; only
  the operator writes it. That part of the Issue stays open.
- A helper that checks a row against a head. The row is a line of the board's
  prose table, and the `go` that uses it already names the head.

## Direction audits

`lib/config.mjs` changed, one of the files whose digests
`lib/direction/qualification.json` binds. The record names the new digest and
stays `pending`, so it approves no more than before.

## Levels

What stands, and its id, are level 2, inside the helper. That a master asks it
and checks the row, and that a worker waits for the `go`, is level 3.
