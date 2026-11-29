# Decisions

Read when a worker sends a question or needs a decision. The operator has not
seen the worker's window, so a choice shown without its meaning is a guess the
operator is being asked to sign.

## Before briefing

1. **Verify what the question rests on** against the item, the confirmed plan
   and the repository. A question built on a wrong reading is answered by
   correcting the reading.
2. **Check whether a retained source already settles it** — the item text, the
   confirmed plan, a repository convention, an earlier decision on the board.
   If so, send the `ANSWER` naming that source, record it, and tell the
   operator in one line afterwards.
3. **Otherwise brief the operator.** Set the row to `decision` and record the
   decision under `## Decisions` with an id.

Always the operator's: a change of scope, a destructive or outward-facing
action, publication or merge authority, accepting a risk a review left open,
spending more than the plan stated, and anything the worker's own stop
conditions route to the operator.

## The brief

```text
Decision D<n> — S<n> <subject> (<item>)
Question: <what is being decided, in plain words>
Why now: <what the session ran into>
Impact: <what the answer changes; what waits meanwhile; what continues>
Options:
  A — <what happens if chosen>; <its cost or risk>
  B — <what happens if chosen>; <its cost or risk>
Recommendation: <option and the reason; the session's own, when it differs>
```

- **Self-contained.** No name from inside the session without saying what it is.
- **Every option states its consequence.** A bare "A or B?" is never a brief.
- **Scale to the decision.** A simple one takes a line per field. A complex one
  adds a `Background` paragraph with what the operator must understand to weigh
  the trade-off, and a locator for the evidence you verified.
- **One decision per brief.** Order several by how much each unblocks.
- Use the host's structured choice prompt only when the whole brief travels
  with it.

## Relaying the answer

Send the operator's words and the chosen option as an `ANSWER` marked as the
operator's decision, and record outcome, source and time under `## Decisions`.
An ambiguous reply is asked again, not interpreted. A decision answers the
question that was asked; it is not a standing grant for the next one.
