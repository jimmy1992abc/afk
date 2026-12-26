# One reader for standing rulings

Issue #68, the part about the keys that 1.5.0 shipped, and #74 item 5. The
Issue stays open for the gate keys.

## Contract

- `lib/standing.mjs` is the only reader of `## standing`. A key stands with a
  valid value and a grant line that gives a UTC time not in the future, each on
  one line of its own. Two lines of one key stand for nothing: the first would
  win in silence, also over a withdrawal written below it.
- A grant line is read whole, also after a `#`: the operator's words may name an
  Issue, and a narrowing may stand behind it.
- `pool.mjs standing [<key>]` prints the result. The master reads the keys with
  it, and the worker's check-in accepts `pool-prompt-binds` only through it.

## Not built

- **The gate keys** `gate-ratifies`, `gate-waiver` and `waiver-classes`. A form
  in which a master only reads them, and each use is one board row for one head,
  was built and taken out again before the merge. The internal review found that
  its id for a grant line left out what followed a `#`, so a decision made under
  a wider grant would have outlived a narrowing. The rule for this area was set
  beforehand: a finding of that weight takes the form out whole. A second form,
  #87, ended the same way; its findings are on #68.
- **Writing `## standing` from a master.** Three passes found P1s there; only
  the operator writes it.

## Limits

- A line that sets a key to `off` and fails a check, a missing time for example,
  withdraws nothing: the key reads as unset, so an approval on a board still
  holds. The helper prints the reason, and the master says it once.

## Direction audits

The section reader it uses lives in `lib/config.mjs`, one of the files whose
digests `lib/direction/qualification.json` binds. The record names the new
digest and stays `pending`, so it approves no more than before.

## Levels

What stands is level 2, inside the helper. That a master and a worker ask it is
level 3.
