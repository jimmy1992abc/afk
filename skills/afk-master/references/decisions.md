# Decisions

Read when a worker asks a question, reports an item it cannot move on, or
reports a decision the operator made in its window. The operator has not seen
the worker's window, so a choice shown without its meaning is a guess the
operator is being asked to sign.

## Before briefing

1. **Verify what the question rests on** against the item, the confirmed plan
   and the repository. A question built on a wrong reading is answered by
   correcting the reading.
2. **Check whether a retained source already settles it** — the item text, the
   confirmed plan, a repository convention, an earlier decision on the board
   for the same question on the same item — and never for anything on the list
   below. If so, answer naming that source, marked as your reading and not the
   operator's decision, record it, and tell the operator in one line
   afterwards.
3. **Settle a small design question yourself**: how to build, inside the item's
   scope, what is already decided. Label the answer as your own judgment, record
   it, and tell the operator in one line afterwards. A major change is never
   yours: one that changes a limit, the direction or a ruling of the operator,
   or sets behaviour they have not decided; nor is anything on the list below.
4. **Otherwise brief the operator.** Set the row to `decision` and record the
   decision under `## Decisions` with an id. An item its session cannot move on
   is briefed the same way — what blocks it and what would clear it — when
   clearing it is the operator's to do.

Always the operator's: a change of scope, a destructive or outward-facing
action, publication or merge authority, accepting a risk a review left open,
a recorded class D aside, spending more than the plan stated, and anything else
the worker's own stop conditions route to the operator, a small design question
aside.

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
- **Keep the session's options in the session's order**, so a letter means one
  thing on both sides.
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

Tell the session the operator's words verbatim, marked as the operator's
decision; the chosen option in full as the operator was shown it, never the
letter alone; and your English rendering beside them, labelled as yours. Record
outcome, source and time under `## Decisions`.

- A reply that alters an option is a new option. Relay it as given, marked as
  the operator's amendment so the session takes it as worded, and say when it
  changes the item's scope, so the worker records that change with its source.
- A reply that could mean two options is asked again, not interpreted.
- The row returns to `working` when the answer is delivered. An answer the host
  holds leaves it `decision`: the session still lacks the decision.
- A decision answers the question that was asked; it is not a standing grant
  for the next one. Where the answer approves what only the operator can
  grant, relay that part under
  [relaying an approval](sessions.md#relaying-an-approval): unless it is about
  this session's own item, it reaches every session on the board.
- An answer the operator gave in the worker's window arrives in that worker's
  report. Record it with that window as its source, return the row to
  `working`, and relay nothing: the session already has it. Tell the operator
  in one line, in their language, what was recorded, so a misreport or a
  mistranslation is caught by the person who said it.
- Where the operator's words in a worker's window and a relayed answer
  disagree, the later words decide. Keep the later under `## Decisions` and
  mark the other superseded.

## When the basis moves

When the evidence under a recorded decision changes after it was made — a
corrected figure, a re-run, a later finding — tell the operator what moved and
whether it changes the order of the options. Verify the new evidence as you
would a question's basis, add it to the decision's entry with its source, and
leave the session working under the standing decision. The decision stands
until the operator reopens it. A changed figure that passes in silence leaves
the operator bound to a choice made on numbers that no longer exist.
