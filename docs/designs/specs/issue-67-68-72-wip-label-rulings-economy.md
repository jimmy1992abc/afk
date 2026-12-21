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
  This PR delivers the first two; the three gate keys were cut at Codex pass
  5 and stay open on #68 (see "PR gate repairs").
- **#72.** A key `economy: on|off`, default `on`, read by the driver, the
  worker route and the master. On, it trims the optional extras the Issue
  lists; on or off, it never trims a required gate.

## Acceptance criteria

### #67

- **AC 1.** A `wip-label` key under `## forge` names one label; the template carries it
  commented, so a new config has none.
- **AC 2.** A bundled helper, `lib/wip-label.mjs`, adds that label to each Issue id it
  is given through the resolved forge: on GitHub
  `gh issue edit <id> --repo <repo> --add-label=<label>`, with `GH_HOST` and
  `GH_REPO` removed from the child's environment so the selector alone names
  the repository, and a host-less selector is written as
  `github.com/OWNER/REPO`. A configured `github-repository` without a host while
  `GH_HOST` names another host is ambiguous: `SKIPPED`, no command. The issue
  read shares that selector, so a read and a write of one Issue name one host.
  A remote names a repository only when it is a network address (scp form or
  one of git's network URL schemes) whose path is exactly OWNER/REPO; a local
  path, `file://` or a one-letter drive host names none. A configured value
  names one only as OWNER/REPO or HOST/OWNER/REPO. It never
  removes or creates a label.
- **AC 3.** With no `wip-label` value it runs no command, prints one `SKIPPED` line and
  exits 0.
- **AC 4.** A failed, refused or timed-out command prints one `FAILED` line for that
  Issue; the remaining Issues are still tried; the exit is 0.
- **AC 5.** A forge with no label adapter (Azure DevOps), an unknown forge, a GitHub
  repository it cannot name, an id that is not a positive integer, or a label
  holding a comma or a double quote (gh reads the value as CSV) prints a `SKIPPED` line with its reason and runs no command
  for it. Exit 0.
- **AC 6.** The driver runs the helper when the run creates an Issue's branch and when
  it opens that Issue's PR, for the Issues that branch or PR covers, records
  each printed line in the ledger, and never waits on or repairs its result.
  It passes only bare numbers of Issues in the tracker the helper writes to
  (`github-repository` when set, else the remote's); a reference to another
  repository is never reduced to its number. With `remote-ci: off` it
  does not run it unless the operator's explicit publication instructions
  cover it, because a label is a tracker write that can start a repository
  workflow; this narrows #67's acceptance text on purpose.
- **AC 7.** The master runs the helper for the Issues a session's scope names when that
  session checks in, so a prompt never started labels nothing; under the same
  repository and `remote-ci: off` rules as the driver.

### #68

- **AC 8.** A `## standing` section holds two keys, each with a `<key>-grant` line —
  who, when (UTC) and the words in English paraphrase, on one line:
  `pool-prompt-binds` (`on`/`off`) and `session-limit` (positive integer, or
  `off`). The template carries them
  commented; an absent key is not standing and today's behaviour holds.
- **AC 9.** A key is standing only when its value is valid and its grant line is not
  blank and gives its UTC time. Otherwise the master treats it as unset, asks as it does today, and
  says once which line it could not read.
- **AC 10.** At intake the master reads `## standing` and records each standing key
  under `## Policy` with `.afk/config.md` as its source, and asks nothing a
  standing key already settles. It reads the key again before each use.
- **AC 11.** Only the operator writes `## standing`; no master or worker does. When
  the operator's own words in a master's window make a ruling standing —
  said once that it holds for every later master, as #53 requires of a
  standing merge word — the master records them under `## Policy` with their
  UTC time and shows the operator the key and grant lines to set. Words
  without that are recorded under that board's `## Policy` alone. A
  narrowing or withdrawal binds that board at once wherever the operator
  says it: in a master's window that master records it; in a worker's window
  the worker reports it with the operator's words and the UTC time they were
  given, and its master records it. The master shows the operator the lines
  that set it for every later master. (Cut at Codex pass 8: masters writing
  the keys; see "PR gate repairs".)
- **AC 12.** A starter prompt carries one `Standing:` line naming the standing keys and
  their values, citing `.afk/config.md`, in place of each ruling's text and
  history.
- **AC 13.** `pool-prompt-binds: on` is the pool's standing approval: setup does not ask
  for it. At a worker's check-in the key replaces only the condition that the
  board's `## Policy` records the approval the message cites: the message
  cites the key and the worker's own read of `.afk/config.md` shows it
  standing. Every other check-in condition — the prompt's path, an active
  board naming the sender as master, the window under `## Pool` — and the
  `holding <S#>` guard are unchanged. A standing `off` granted after the
  approval a message cites withdraws it, at check-in and when the master sends
  a prompt; between a standing key and a board's own record, the later word
  holds. Under a standing `off` with no later word for the board, intake
  offers no pool. A window whose check-in failed returns to its state before
  the send. A withdrawn approval, found at a send or by a failed check-in,
  stops every pool send: no row is set `ready to clear`, and every
  `ready to clear` row and the failed check-in's rows go `ready` on the manual
  prompt route.
- **AC 14.** `session-limit` is the operator's stated number for the session limit.
- **AC 15–18 (cut from this PR).** Gate ratification (`gate-ratifies`) and
  project-gate waivers (`gate-waiver`, `waiver-classes`), with the worker's
  relay rule, were taken out at Codex pass 5 and stay open on #68 with the
  findings that drove the cut. `off` withdraws either remaining key.

### #72

- **AC 19.** `economy:` under `## economy`: absent or blank → `on`; `off` → off; any
  other value is a reported config error read as `on`. The template writes
  `economy: on`, so `afk-init` puts it into every new config.
- **AC 20.** One reference, `skills/afk/references/economy.md`, states the resolution
  rule, what economy trims for the worker (Issue items 1–5) and the master
  (items 6–9), and what it never trims.
- **AC 21.** The driver resolves economy at kickoff, records it and its source in the
  ledger and restates it with the gate profile. The driver's design debate,
  the implementation pilot's self-review, the driver's reports and subagent
  dispatch, the worker route's reports, and the master's archiving, posting,
  stall checks and diff and log reads each route to `economy.md`.
- **AC 22.** The never-trimmed set: the internal review, whose model tier is economy's
  only effect on it; every required external role and its closure loop; the
  full suite once on the final commit; every project gate; the remote check
  reading; any check a project's rules make mandatory; complete logs retained
  at their locators; and the master's acceptance steps — criteria, per-head
  review reads, state and check reading, its own suite run on the delivered
  revision, project gates and housekeeping.
- **AC 22a.** The debate's economy exit: after one round and one narrow re-check of
  that round's repairs, the debate ends when no finding is untriaged, no
  supported P1 is open and no claim the design depends on is unverified, and
  the re-check has given each finding the round repaired a disposition: Fixed
  when closed, an unclosed P1 another round, an unclosed P2 or minor Deferred
  with its reason. A
  P2 or minor the re-check raises is Deferred with its reason. A supported
  P1 the re-check raises or leaves open means another round.
- **AC 22a2.** A worker with economy on announces a step it expects to keep it
  silent past the stall interval in one line: the step and its expected end
  (UTC). The worker reporting contract lists it, and economy's report limits
  allow it; the master's stall check waits for that time.
- **AC 22b.** Tiers are those of the master's model-label table, read host-neutrally:
  economy for search and mechanical work, standard for a reviewer or critic,
  frontier for design and risky implementation. A reviewer of a design-heavy
  or high-blast-radius change keeps the stage's own model line.
- **AC 23.** A selftest pins the default, the skip set, the never-trimmed set, that no
  never-trimmed step appears in the skip set, and every route.
- **AC 24.** The driver's "Quality and proportionality" section names economy as an
  operator setting that trims only listed optional work.

### Release

- **AC 25.** Version 1.5.0 in every mirrored manifest; `docs/releases/1.5.0.md`; the
  README config block shows the new keys.

## Frozen issue contract

The acceptance criteria above, with these invariants:

- **No required gate moves.** Economy on or off, every item of AC 22 runs as
  today. A supported P1 is never left open by a trimmed round.
- **Absent keys change nothing** except economy, whose default is `on` by the
  operator's choice in #72. A config with no `wip-label` runs no label
  command; a config with no `## standing` keys behaves as 1.4.2.
- **Authority does not widen.** A standing key is the operator's recorded
  grant, set by the operator; a master records the operator's words and
  shows the lines to set; a narrowing or withdrawal binds the board it is
  said for at once. A master's own judgment never becomes a standing key.
- **No project specifics** in any plugin file.
- **Level vocabulary.** The label helper constrains only runs routed through
  it (level 2 when invoked); everything else is level 3 doctrine.

Allowed user-visible changes: economy is on by default for every config,
existing ones included; a configured label appears on scoped Issues, except
under `remote-ci: off`; masters stop asking what a standing key settles.

The Issue's "replay against main" is a project's own rule: it stays never
trimmed only where that project's rules make it mandatory; the release note
says so.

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
  Unverified against `gh` itself; it is the documented `--flag=value` form of
  the flag library `gh` uses. Risk: a label like that is a configuration
  mistake, and the test pins the argv the helper builds.
- `GH_HOST` applies wherever a hostname is not given (`gh help environment`),
  so a bare `OWNER/REPO` selector could reach another host; the helper removes
  it from the child's environment.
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
the board's `## Policy` row, the starter prompt and the handover prompt's
policy line. The worker route changes at check-in (the pool approval may be a
key). One new master reference section owns the keys' grammar and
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

Master item 9 governs only how the master reads diffs and logs; every
acceptance step still runs and never takes a worker's reported counts in its
place.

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
| `skills/afk-implementation-pilot/SKILL.md` | edit | economy route at self-review |
| `skills/afk-master/SKILL.md` | edit | routes |
| `skills/afk-master/references/planning.md` | edit | standing keys section, intake, session limit |
| `skills/afk-master/references/board.md` | edit | policy row, archive size, posting |
| `skills/afk-master/references/sessions.md` | edit | `Standing:` line, label, stall check |
| `skills/afk-master/references/pool.md` | edit | approval from config |
| `skills/afk-master/references/acceptance.md` | edit | economy diff reads, session-finish post |
| `skills/afk-master/references/handover.md` | edit | keys not copied |
| `skills/afk-master/references/worker.md` | edit | check-in key, reports |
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
  usage errors; `GH_HOST`/`GH_REPO` absent in the child. Fake `gh` on `PATH`
  records its argv and environment; POSIX only, skipped on
  Windows with a reason, as the existing fake-CLI tests do.
- `lib/forge.test.mjs`: `labelCommand` per forge; `issueCommand` unchanged.
- `scripts/economy-rules.test.mjs`: template default; resolution rule; skip
  and never-trimmed sets, the master's acceptance steps included; disjointness;
  the debate exit; routes from the driver, design review, kickoff,
  implementation pilot, worker route, master and internal review.
- `scripts/master-session-rules.test.mjs`: the standing section's keys and
  grant rule in the template and the master reference; intake, pool, session
  limit, prompt, acceptance and worker pins.
- Full local checks: `node --test`, skill lint, link check, provenance scan,
  manifest sync check, version check, markdown lint.

## Design debate

Round 1 (critic: Claude Opus subagent, read-only) on 71d626a; all admitted:

- C1 P1: a one-off grant written as standing → write only on words that make
  it standing; withdrawal path from a worker's window (AC 11).
- C2 P1: a fallback role could ratify → `gate-ratifies` names families; a
  substitute never ratifies (AC 8, 15).
- C3 P1: the master's acceptance steps missing from the never-trimmed set →
  added; item 9 limited to diff and log reads (AC 22, Approach).
- C4 P2: key could read as replacing every check-in condition → replaces only
  the policy condition (AC 13).
- C5 P2: master labelled under `remote-ci: off` and on posted prompts → labels
  at check-in, same rules as the driver (AC 7).
- C6 P2: economy exit undefined → AC 22a.
- C7 P2: pilot self-review not routed → added (AC 21, files).
- C8 P2: tiers undefined for the driver; high-blast-radius review → AC 22b.
- C9 P2: `GH_HOST` and cross-repository references → child environment and
  caller rule (AC 2, 6).
- C10 minor: project replay rule → release note (frozen contract).
- C11 minor: `=` form marked unverified; `remote-ci: off` narrowing recorded.

Round 2 (narrow re-check, economy) on e150232: C1–C11 resolved by name. New:

- N1 P2: stripping `GH_HOST` sends a configured host-less
  `github-repository` meant for an Enterprise host to github.com → Deferred
  from the debate under the economy exit; the implementation adopts the
  critic's minimal fix (AC 2), which internal review and the external role
  read.

The debate ends under the economy exit (AC 22a): no untriaged finding, no open
supported P1, no unverified claim the design depends on.

## PR gate repairs

Internal review r1 (IR1–IR7) and Codex pass 1 (CX1–CX9) were admitted and
repaired; the run ledger keeps each finding and its verification. Contract
changes they made: AC 2 writes name the host; AC 6 passes Issues of the
tracker the helper writes to; AC 18 rereads the key and binds the decision to
the head, with a pre-merge request route; `off` withdraws every key; the
economy exit also excludes contested findings; economy report limits keep a
child stage's required return fields.

Codex pass 2 (CX10–CX16) was admitted and repaired: only a role the profile
gave a named family ratifies, never a fallback; a standing `pool-prompt-binds:
off` granted after an approval withdraws it at check-in and at sending; the
helper's timeout kills with SIGKILL; a label holding a double quote is
skipped; an announced long step moves the stall wakeup to the later time; the
economy exit needs a disposition for each repaired finding; acceptance's and
the posting checklist's full-list points defer to the economy posting rule. A
structural-lens sweep over the whole diff then added: the later of a standing
key and a board's own record holds; a taking-over master rereads
`## standing`; a selftest runs the installed `gh` over the built command with
`--help`; and pins for each master route an economy trim meets.

Codex pass 3 (CX17–CX21) was admitted and repaired, the review extended past
three cycles because its P1 count fell 4, 2, 1 and each round's findings were
new: a remote names a repository only when its path is exactly OWNER/REPO,
and a configured value only as OWNER/REPO or HOST/OWNER/REPO, for reads and
writes alike; the shared selector always names the host, so the relay's
issue read and the label write agree under any `GH_HOST`; a window whose
check-in failed returns to its prior state, and with the approval withdrawn
its rows go to the manual route; a commit that only records a sign-off keeps
the ratification decision; and the economy exit gives every repaired finding
a disposition.

Codex pass 4 (CX22–CX27) was admitted and repaired: a commit that only
records a sign-off is covered only by the master's new decision naming its
head, and, swept across every key a worker relies on, any later commit of the
worker's own needs a new decision before it reports or merges on it;
economy's diff-read trim yields to a full read where a standing ruling turns
on a diff's content; a remote path with an empty segment names no
repository; a configured `github-repository` emptied by removing its userinfo
is refused, not replaced by the remote; the helper's CLI runs through a
symlinked plugin root.

Codex pass 5 (CX28–CX32) returned a third P1 in #68's ratification logic:
recording a ratification's decision id in a tracked file makes a new head
that needs a new decision, which needs recording again, so the loop never
converges. Under the coordinating session's standing rule for that case, the
three gate keys (`gate-ratifies`, `gate-waiver`, `waiver-classes`), the
master's standing gate rulings and the worker's relay rule were cut from this
PR together, since they share the decision-per-head mechanism and a pass 5
P2 (a changed grant did not invalidate an earlier decision) sat there too.
They stay open on #68 with these findings. The other pass 5 P2s were
repaired: pool setup reads a standing `pool-prompt-binds: off` before
allocating windows and asks nothing; an HTTP remote with an explicit port
names no repository; the one stall wakeup goes to the earliest check time
across sessions, each adjusted for an announced long step. With no standing
ruling left that turns on a diff's content, economy's diff-read clause for
one was removed with them.

Codex pass 6 (CX33–CX38) returned 2 P1, 3 P2 and 1 P3; the PR stopped at a
checkpoint, and the operator reopened it for up to three more cycles. All six
were admitted and repaired in one batch: a remote names a forge, repository
or organization only when it is a network address — git reads a scheme-less
path, `file://`, an unknown scheme or a drive path as local — swept across
every parser in `lib/forge.mjs`; a worker relays a standing key's narrowing
with the UTC time the operator gave it, and every write to `## standing`
goes in only over an older grant line, which must give its time; intake
offers no pool under a standing `off`; a withdrawn approval, found at a send
or by a failed check-in, takes every `ready to clear` row back to the manual
route; a worker's long-step notice is a sanctioned one-line report; and the
helper's CLI guard treats an `argv[1]` naming no file as not this module.

Codex pass 7 (CX39–CX43) returned 1 P1 and 4 P2. The P1 was admitted and
repaired: two masters could each reread an old grant and write in reverse
order, so every write to `## standing` now runs under one shared lock around
the reread, the time comparison and the single write of key and grant line.
The four P2s lie off that path and, under the operator's rule for this
review, are recorded on their Issues rather than repaired here: URL
normalisation can reshape a remote path before the OWNER/REPO check (#67); a
row that becomes eligible after a withdrawn pool approval has no route
(#68); a worker is not given the stall interval its long-step notice depends
on, and economy's master log read can skip a not-evaluated notice that
acceptance must read (#72).

Codex pass 8 (CX44, CX45 and repeats of CX40–CX43) returned a third
consecutive P1 in the masters' writes of `## standing`: a lock left by a
crashed master would block a withdrawal's write while other masters and
workers kept reading the old `on`. Under the same rule as the pass 5 cut, the
writes were taken out rather than given more mechanism: only the operator
sets `## standing`; a master records the operator's standing words and any
narrowing or withdrawal under its board's `## Policy` at once, binding that
board by the later-word rule, and shows the operator the lines to set. The
time a worker relays with a withdrawal stays, for that record. The writes
and the findings behind the cut stay open on #68. The pass 8 P2 on the same
path was repaired: a pool approved by the key itself is withdrawn once the
key no longer stands `on`, as is one withdrawn under the board's
`## Policy`, and a worker's check-in honours both. CX41 lies in the section
that repair rewrote and was repaired with it: a row that becomes eligible
while the approval is withdrawn goes to the manual route. CX40, CX42 and
CX43 stay recorded on their Issues.
