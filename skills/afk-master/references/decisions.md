# Decisions

Read when a worker sends a question or needs a decision. The operator has not
seen the worker's window, so a choice shown without its meaning is a guess the
operator is being asked to sign.

## Before briefing

1. **Verify what the question rests on** against the item, the confirmed plan
   and the repository. A question built on a wrong reading is answered by
   correcting the reading.
2. **Check whether a retained source already settles it** — the item text, the
   confirmed plan, a repository convention, an earlier decision on the board
   for the same question on the same item — and never for anything on the list
   below. If so, send the `ANSWER` naming that source and marked as your
   reading, not the operator's decision, record it, and tell the operator in
   one line afterwards.
3. **Otherwise brief the operator.** Set the row to `decision` and record the
   decision under `## Decisions` with an id. A `QUESTION` reporting an item the
   driver left outstanding, or a run that paused itself, is briefed the same
   way: what blocks it and what would clear it.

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
Recommendation: <the session's option and reason; yours, labelled, when it differs>
```

- **In the operator's language.** Translate the worker's English; keep
  identifiers, commands and quoted evidence as written.
- **Self-contained.** No name from inside the session without saying what it is.
- **Every option states its consequence.** A bare "A or B?" is never a brief.
- **Say what you could not verify.** A figure you did not check is the
  session's estimate and is labelled as one.
- **Scale to the decision.** A simple one takes a line per field. A complex one
  adds a `Background` paragraph with what the operator must understand to weigh
  the trade-off, and a locator for the evidence you verified.
- **One decision per brief.** Order several by how much each unblocks, say
  where one answer changes another's options, and close with one line the
  operator can answer them all in.
- Use the host's structured choice prompt only when the whole brief travels
  with it.

A recommendation is advice. The choice stays the operator's.

## Relaying the answer

Send the operator's words verbatim and the chosen option's full text as it was
briefed, never its letter alone, as an `ANSWER` marked as the operator's
decision, with your English rendering beside them, labelled as yours, and
record outcome, source and time under `## Decisions`. A brief keeps the
session's options in the session's order, so a letter means one thing on both
sides.

- A reply that alters an option is a new option. Relay it as given, marked as
  the operator's amendment to that decision so the session takes it as worded
  and does not ask again, and say in
  the `ANSWER` when it changes the item's scope, so the worker records that
  change with its source. A decision that changes or narrows one session's
  scope or policy is recorded against that session, binds no other, and is
  carried under `Standing` in each of its later blocks.
- A reply that could mean two options is asked again, not interpreted.
- The row returns to `working` when the answer is delivered. An answer the host
  holds leaves it `decision`: the session still lacks the decision.
- A decision answers the question that was asked; it is not a standing grant
  for the next one.
- An answer the operator gave in the worker's window arrives as `DECIDED` from
  that row's session. Record it with that window as its source, return a row
  that was `decision` to `working` and send no `ANSWER`: the session already has it. Tell the operator in one line,
  in their language, what was recorded, so a misreport or a mistranslation is
  caught by the person who said it.

## When the basis moves

When the evidence under a recorded decision changes after it was made — a
corrected figure, a re-run, a later finding — tell the operator what moved and
whether it changes the order of the options. Verify the new evidence as you
would a question's basis, add it to the decision's entry with its source, and
leave the session working under the standing decision. The decision stands
until the operator reopens it. A changed figure that passes in silence leaves
the operator bound to a choice made on numbers that no longer exist.
