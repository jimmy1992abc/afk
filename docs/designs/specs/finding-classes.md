# Finding classes

A run spent its time on findings that no user would meet, and each repair asked
for a further paid review. The classes put the likely and the harmful first, and
let a recorded risk stay open.

## Contract

- One switch, `finding-classes` under `## review`, default `on`. `off` keeps the
  rules of 1.5.0 for findings, the allowance, the merge bar and follow-ups. A
  value that is neither is read as `off`: that side repairs more and holds more
  merges.
- One doctrine: [review convergence](../../../skills/afk/references/review-convergence.md)
  holds the classes, and the sentences of 1.5.0 they replace are marked there as
  "with the classes off". P1 elsewhere means A or B; P2 and minor mean C or D.
  The five dispositions keep their meaning.
- A and B are still admitted only on the evidence 1.5.0 asks for. The class line
  sorts; it proves nothing.
- The steps without a switch are the check of an old Issue, closing an Issue
  with its PR, one reading of the whole diff, and the master's small design
  answers.

## Invariants

| Must hold | Where it is written |
| --- | --- |
| A finding against the change's own contract or a hard rule of the project is never D | Finding classes |
| An A or a B of the change is never deferred, and one a role finds after its batch leaves the PR not ready | Finding admission; Review-cycle allowance |
| A verdict is kept only over C fixes and D records on the same merge-base, and the full suite still runs | A kept verdict |
| A C fix that changes behaviour the project's rules guard keeps no verdict | A kept verdict |
| No folder is created in a project unasked | Finding classes |
| An Issue is opened only with the operator's approval | the master's handover reference |
| The master's own answer never changes a limit, the direction, a ruling or undecided behaviour | the master's decisions and worker references |

## Sentences the kept verdict narrows

| File | Sentence |
| --- | --- |
| `review-convergence.md` | A stamp needs a verdict that asks for no content change; a content fix invalidates that verdict; all role verdicts name the same `HEAD`; a later-role change invalidates every earlier stamp; readiness needs current-revision reviews |
| `publication.md` | A content fix restarts ordered roles; a content fix after Ready invalidates affected stamps; local completion needs current-revision reviews |
| `external-review.md` | Every clean result covers the same final revision; a content change invalidates every stamp |
| `review-evidence.md` | A changed target invalidates every role's receipt |
| `afk-internal-review` | The final report needs all roles clean on the same `HEAD` |
| `afk-master` `acceptance.md` | A review counts only for the head it read |
| `economy.md` | The master reads a diff by its counts and hunk headers |

## Not built

- A verdict kept over a merge of the base, or over a change of tests alone: each
  needs a proof that the change under review is the same.
- A helper that reads the key or checks a class. Classing is level 1 judgment,
  and following the allowance is level 3.
- An index of the records. The file name is the entry.
