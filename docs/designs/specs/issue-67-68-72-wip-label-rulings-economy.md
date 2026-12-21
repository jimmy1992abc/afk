# Issues 67, 68, 72: work-in-progress label, standing rulings, economy mode

Three configuration features delivered in one change: a work-in-progress
label the driver and the master add to scoped Issues (#67), standing operator
rulings read from `.afk/config.md` instead of re-asked by every master (#68),
and an economy mode, on by default, that trims optional work and never a
required gate (#72).

## Spec review

- **#67.** A project that labels in-progress Issues with a workflow pays a
  billed minute per few-second run. The driver should add a configured label
  itself when it creates a run's branch or opens its PR, and the master when it
  assigns an Issue. Add-only, best-effort, nothing without the key.
- **#68.** Five operator rulings travel today as board policy lines that each
  master copies forward by hand: a prompt sent into a cleared pool window runs
  without an ok; a live-session limit; an external gate's clean pass standing
  as the operator's sign-off on rule text; the master waiving a project-gate
  finding it verified false; standing waiver classes. Each becomes a config key
  with its grant, read at intake, cited by workers, and withdrawn the same way.
- **#72.** A key `economy: on|off`, default `on`, read by the driver, the
  worker route and the master. On, it trims the optional extras the Issue
  lists; on or off, it never trims a required gate.

## Acceptance criteria

### #67

1. A `wip-label` key under `## forge` names one label; the template carries it
   commented, so a new config has none.
2. A bundled helper, `lib/wip-label.mjs`, adds that label to each Issue id it
   is given through the resolved forge: on GitHub
   `gh issue edit <id> --repo <repo> --add-label=<label>`. It never removes or
   creates a label.
3. With no `wip-label` value it runs no command, prints one `SKIPPED` line and
   exits 0.
4. A failed, refused or timed-out command prints one `FAILED` line for that
   Issue; the remaining Issues are still tried; the exit is 0.
5. A forge with no label adapter (Azure DevOps), an unknown forge, a GitHub
   repository it cannot name, an id that is not a positive integer, or a label
   holding a comma prints a `SKIPPED` line with its reason and runs no command
   for it. Exit 0.
6. The driver runs the helper when the run creates an Issue's branch and when
   it opens that Issue's PR, for the Issues that branch or PR covers, records
   each printed line in the ledger, and never waits on or repairs its result.
   With `remote-ci: off` it does not run it unless the operator's explicit
   publication instructions cover it, because a label is a tracker write that
   can start a repository workflow.
7. The master runs the helper for the Issues a starter prompt's scope names
   when it sends that prompt into a pool window or posts it to the operator.

### #68

8. A `## standing` section holds five keys, each with a `<key>-grant` line —
   who, when (UTC) and the words in English paraphrase, on one line:
   `pool-prompt-binds` (`on`/`off`), `session-limit` (positive integer),
   `gate-ratifies` (`on`/`off`), `gate-waiver` (`on`/`off`) and
   `waiver-classes` (classes separated by `;`). The template carries them
   commented; an absent key is not standing and today's behaviour holds.
9. A key is standing only when its value is valid and its grant line is not
   blank. Otherwise the master treats it as unset, asks as it does today, and
   says once which line it could not read.
10. At intake the master reads `## standing` and records each standing key
    under `## Policy` with `.afk/config.md` as its source, and asks nothing a
    standing key already settles. It reads the key again before each use.
11. A grant, narrowing or withdrawal the operator gives in a master's window is
    written by that master into `## standing`, the grant line naming the latest
    change, and recorded under `## Policy`. Only the operator's own words in
    that window authorize the write. Every later master reads it.
12. A starter prompt carries one `Standing:` line naming the standing keys and
    their values, citing `.afk/config.md`, in place of each ruling's text and
    history.
13. `pool-prompt-binds: on` is the pool's standing approval: setup does not ask
    for it, and a worker's check-in accepts a prompt whose message cites the key
    once its own read of `.afk/config.md` shows the key standing. The
    `holding <S#>` guard is unchanged.
14. `session-limit` is the operator's stated number for the session limit.
15. `gate-ratifies: on`: where a project rule requires the operator's sign-off
    on a change's text, a clean pass of every required external role on the
    head carrying that text stands as that sign-off. The master records it as a
    decision with its id; the worker cites that decision where the project
    records the sign-off. A sign-off the project requires the operator to make
    personally — a signature, a signed file — is not covered. A later change to
    that text needs a new clean pass.
16. `gate-waiver: on`: the master may waive a project-gate finding it verified
    false on code that gate approved before, never on the change's own new
    lines. It records the waiver as a decision, relays it to the worker, and
    tells the operator after.
17. `waiver-classes`: the master waives only a finding it verified lies inside
    a granted class, within that class's stated limits, records each use as a
    decision, relays it, and tells the operator after. A finding confirmed as a
    real defect on the change's own new lines is never waived by either key.
18. A worker applies a ratification or waiver only when the master relays it
    with the key, its grant line and the decision id; it records them in its
    ledger. Without that, the gate's finding bars the merge as today.

### #72

19. `economy:` under `## economy`: absent or blank → `on`; `off` → off; any
    other value is a reported config error read as `on`. The template writes
    `economy: on`, so `afk-init` puts it into every new config.
20. One reference, `skills/afk/references/economy.md`, states the resolution
    rule, what economy trims for the worker (Issue items 1–5) and the master
    (items 6–9), and what it never trims.
21. The driver resolves economy at kickoff, records it and its source in the
    ledger and restates it with the gate profile. The driver's design debate
    and self-review, its reports and subagent dispatch, the worker route's
    reports, and the master's archiving, posting, stall checks and verification
    reads each route to `economy.md`.
22. The never-trimmed set: the internal review; every required external role
    and its closure loop; the full suite once on the final commit; every
    project gate; the remote check reading; any check a project's rules make
    mandatory; complete logs retained at their locators.
23. A selftest pins the default, the skip set, the never-trimmed set, that no
    never-trimmed step appears in the skip set, and every route.
24. The driver's "Quality and proportionality" section names economy as an
    operator setting that trims only listed optional work.

### Release

25. Version 1.5.0 in every mirrored manifest; `docs/releases/1.5.0.md`; the
    README config block shows the new keys.

## Frozen issue contract

The acceptance criteria above, with these invariants:

- **No required gate moves.** Economy on or off, every item of AC 22 runs as
  today. A supported P1 is never left open by a trimmed round.
- **Absent keys change nothing** except economy, whose default is `on` by the
  operator's choice in #72. A config with no `wip-label` runs no label
  command; a config with no `## standing` keys behaves as 1.4.2.
- **Authority does not widen.** A standing key is the operator's recorded
  grant; a master writes one only on the operator's own words in its window;
  a worker applies a waiver or ratification only with key, grant and decision
  id. A master's own judgment never becomes a standing key.
- **No project specifics** in any plugin file.
- **Level vocabulary.** The label helper constrains only runs routed through
  it (level 2 when invoked); everything else is level 3 doctrine.

Allowed user-visible changes: economy is on by default for every config,
existing ones included; a configured label appears on scoped Issues; masters
stop asking what a standing key settles.

Non-goals: removing or creating labels; Azure DevOps tags; a parser helper for
`## standing` (it is read like `remote-ci`, by the reading agent); a one-time
notice for the economy default (the kickoff restatement shows it every run,
and the release note names it); where tests run (#68 excludes it); a
merge-word key (#53 already carries it).

Smallest causal boundary: the config template and README block; one helper
beside `lib/forge.mjs`; the driver's SKILL.md, kickoff, design review,
publication and a new economy reference; the internal review entry point's
model line; the master's SKILL.md and its planning, board, sessions, pool,
acceptance, handover and worker references; the operator guide; the release
files and tests.

## Assumptions

- `gh issue edit --add-label` exits non-zero when the label does not exist in
  the repository, and zero when the Issue already carries it. Unverified here
  (verifying would write to a real tracker). Risk: none for correctness — any
  non-zero is a `FAILED` line and the run continues; a zero is reported as
  labelled.
- `gh` reads `--add-label` as a comma-separated list. From its help text; a
  comma in the value would add two labels, so the helper refuses it.
- The `=` form keeps a label that begins with `-` from being read as a flag.
- A label holding `#` cannot be configured: the shared config reader strips
  from `#` as a comment. Stated in the template.

## Approach

### Label helper (#67)

`lib/forge.mjs` already owns which CLI answers for which forge and how the
GitHub repository is named. Its GitHub repository selection moves into one
function used by both `issueCommand` and a new `labelCommand(forge, id, label,
options)`, so the selector is not copied. `labelCommand` returns the `gh issue
edit` argv for GitHub and `{ unsupported }` for every other forge.

`lib/wip-label.mjs` is the CLI:

```text
node "<plugin-root>/lib/wip-label.mjs" --afk-dir "<main-worktree>/.afk" --remote "<origin url>" <id>...
```

It reads `## forge` with the strict section reader, resolves the forge with
`resolveForge`, and for each id builds and runs the command with a timeout,
printing one line per outcome: `wip-label: SKIPPED: <reason>`,
`wip-label: #<id> labelled <label>` or `wip-label: #<id> FAILED: <reason>`.
An unreadable config is a `SKIPPED` line: the label is best-effort and
skipping it is the side of less exposure. A missing `--afk-dir`, `--remote` or
id is a usage error, exit 2.

Prose alone could not make the read, the skip reasons and the argv shape
testable; a helper beside the forge adapter can, against a fake `gh` on
`PATH`.

### Standing rulings (#68)

`## standing` is read by the master the way the driver reads `remote-ci`: the
reference states the grammar, the valid values and what an invalid line means.
The master's references change where each ruling is asked or applied today:
pool setup step 3 (approval), the session limit's cap, intake's policy step,
the board's `## Policy` row, the starter prompt, acceptance's project gates,
and the handover prompt's policy line. The worker route changes at check-in
(the pool approval may be a key) and at finishing (a relayed waiver or
ratification). One new master reference section owns the keys' grammar and
rules, so the other references link to it instead of restating it.

### Economy (#72)

`skills/afk/references/economy.md` is the one source: resolution, the worker
trims, the master trims, the never-trimmed set. Each consuming reference adds
one routed sentence at the step it trims; none restates the lists. The design
debate's exit rule names the economy exit explicitly, so the two rules cannot
be read as contradicting. The internal review's "strongest available model"
line defers to the standard tier under economy, as #72 item 4 asks; its lenses
and closure are unchanged.

Alternatives rejected: a per-step economy flag (nine keys for one operator
choice); putting economy under `## review` (it governs reports and the board
too); copying the lists into each reference (they would drift).

## Files to change

| Path | Change | Reason |
| --- | --- | --- |
| `templates/afk-config.example.md` | edit | `wip-label`, `## standing`, `## economy` |
| `lib/forge.mjs` | edit | shared GitHub selector; `labelCommand` |
| `lib/wip-label.mjs` | new | #67 helper |
| `lib/wip-label.test.mjs` | new | helper tests, fake `gh` |
| `lib/forge.test.mjs` | edit | `labelCommand` |
| `skills/afk/SKILL.md` | edit | routes; quality section |
| `skills/afk/references/economy.md` | new | #72 source |
| `skills/afk/references/kickoff.md` | edit | resolve and restate economy |
| `skills/afk/references/design-review.md` | edit | economy exit |
| `skills/afk/references/publication.md` | edit | label step |
| `skills/afk-internal-review/SKILL.md` | edit | model line |
| `skills/afk-master/SKILL.md` | edit | routes |
| `skills/afk-master/references/planning.md` | edit | standing keys section, intake, session limit |
| `skills/afk-master/references/board.md` | edit | policy row, archive size, posting |
| `skills/afk-master/references/sessions.md` | edit | `Standing:` line, label, stall check |
| `skills/afk-master/references/pool.md` | edit | approval from config |
| `skills/afk-master/references/acceptance.md` | edit | ratification, waivers, diff reads |
| `skills/afk-master/references/handover.md` | edit | keys not copied |
| `skills/afk-master/references/worker.md` | edit | check-in key, relayed waiver, reports |
| `scripts/economy-rules.test.mjs` | new | #72 selftest |
| `scripts/master-session-rules.test.mjs` | edit | #68 pins |
| `docs/master-session.md`, `README.md` | edit | operator guide, config block |
| manifests, `docs/releases/1.5.0.md` | edit/new | 1.5.0 |

## Execution surface

Writes: the files above. Generated: the manifests, by
`node scripts/sync-marketplace.mjs` after the version in
`.claude-plugin/marketplace.json` changes. Executed, read only: `node --test`,
the lint, link, provenance, version and markdown checks. No tracker write in
tests: the helper runs against a fake `gh`.

## Risk assessment

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Economy read as permission to skip a required gate | low | high | never-trimmed set in the one source; selftest that the skip set names none of it |
| A standing key applied without the operator's grant | low | high | grant line required; write only on the operator's words; worker needs key, grant and decision id |
| Wrong tracker labelled | low | medium | forge adapter's existing repository selection; ids only for the given remote |
| Economy default surprises an existing install | medium | low | kickoff restatement every run; release note; `economy: off` |

## Out of scope

Label removal, label creation, Azure tags, test-host rules, a standing merge
word key, a default-change notice for economy.

## Test plan

- `lib/wip-label.test.mjs`: no key; blank key; unreadable config; Azure forge;
  GitHub with no nameable repository; bad id; comma label; success argv
  (`--add-label=` form, `--repo`); one failure among several ids; timeout;
  usage errors. Fake `gh` on `PATH` records its argv; POSIX only, skipped on
  Windows with a reason, as the existing fake-CLI tests do.
- `lib/forge.test.mjs`: `labelCommand` per forge; `issueCommand` unchanged.
- `scripts/economy-rules.test.mjs`: template default; resolution rule; skip
  and never-trimmed sets; disjointness; routes from the driver, design review,
  kickoff, worker route, master and internal review.
- `scripts/master-session-rules.test.mjs`: the standing section's keys and
  grant rule in the template and the master reference; intake, pool, session
  limit, prompt, acceptance and worker pins.
- Full local checks: `node --test`, skill lint, link check, provenance scan,
  manifest sync check, version check, markdown lint.
