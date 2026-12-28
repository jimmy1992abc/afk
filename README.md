# afk-skills

[![validate](https://github.com/jimmy1992abc/afk/actions/workflows/validate.yml/badge.svg)](https://github.com/jimmy1992abc/afk/actions/workflows/validate.yml)
[![plugin version](https://img.shields.io/github/package-json/v/jimmy1992abc/afk?label=plugin)](plugin.json)
[![license](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

**Away-From-Keyboard autonomous execution for AI coding agents.** Hand your
agent a scoped set of issues, walk away, and come back to PR-ready work that a
*different* model has already reviewed.

`afk-skills` packages a stack-agnostic waterfall — design, plan, tests,
implementation, self-review, internal review, ordered independent external
review, full test suite, handoff — as a cross-agent plugin. It works with Claude
Code, Codex, Copilot, and any host that reads a `skills/` directory.

The plugin stays generic. Project-specific commands, merge preferences,
invariants, reports, and run ledgers live in the consuming repository's
gitignored `.afk/` directory — nothing about your project is ever written back
into the plugin.

## What's new in 1.6.0

- **The Codex gate's default changed:** it reviews on `gpt-6.2-sol` instead of `gpt-6.3-astra`, at a quarter of the price per token. To keep Astra, set `CODEX_REVIEW_MODEL=gpt-6.3-astra` in the environment, or pass `--model astra` for one review. A model you already pin stays as it is.
- **Findings get a class first, on by default:** a finding that does major harm (A) or goes wrong in normal use (B) is repaired, a few lines (C) are folded in, and the rest (D) is recorded and left open, with no Issue. A PR gets one internal review and one pass of each external role, and one more only after an A or a B was repaired. A recorded D no longer holds an automatic merge. `finding-classes: off` under `## review` keeps the rules of 1.5.0.
- **Fewer questions and follow-ups in a master session:** only an A or a B becomes a follow-up, no slot is kept for draining the rest, and the master answers small design questions itself, labelled as its own; a major change still comes to you.
- **Old Issues are checked first:** an Issue from before the project's last change of direction, or older than about a month, is held against today's code before it is planned, and designed anew where it is outdated.
- **Newer review models:** the Claude reviewer defaults to `claude-opus-5-6`, the MiMo reviewer and relay to `mimo-v2.6-pro`; the `opus`, `sonnet` and `sol` shortcuts select `claude-opus-5-6`, `claude-sonnet-5-6` and `gpt-6.2-sol`. Every default model is now named in one place.
- **A pool master goes on from two files:** it keeps your standing rules in `.afk/master/guide.md` and the current state in `.afk/master/now.md`, and a hook names both after each compaction. In a new window, type `/afk-master continue`: no handover is written or pasted. One line in the guide holds the merge word for every master of the project, and `pool.mjs state` prints how it stands and what in the files is out of form.
- **Windows that clear or compact themselves, off until you set it:** with `pool-self-clear: on` under `## standing`, a finished pool window clears itself and its master starts the next item there; with `pool-self-compact: on`, a waiting worker compacts its conversation; with `master-self-clear: on`, a master with a window pool clears its own window at a quiet point and goes on from its two files. A window says that it clears in 20 seconds, and any message you send in that time keeps it. They need Claude Code 2.1.327 or later; an older one leaves the window as it is and says so.
- **Standing rulings, one reader:** `pool.mjs standing` shows which keys under `## standing` stand and why another does not; the master and each worker decide by it, so a key without a valid grant line approves nothing.
- **Quiet sessions and a session table:** a worker silent for 50 minutes is asked where it stands, with economy mode on or off, unless it said which event or time ends its wait. Each time a session finishes, the post shows every session with its topic, model and progress; ask for it at any time.
- **Work in a window nobody can clear:** with your approval, a finished pool window can run its next small item as a shell around one fresh subagent, so the finished conversation is not carried into the work. `/clear` stays the rule.
- **Remotes and logs:** a remote that git may read differently from the URL parser names no repository, so no Issue is read or labelled in another one; set `github-repository` under `## forge` where that applies to you. With economy mode on, and in a master's verification, a log read keeps every notice of a skipped or not evaluated check.

See the [release notes](docs/releases/1.6.0.md) for the upgrade from 1.5.0.

## What's new in 1.5.0

- **Economy mode, on by default:** sessions leave out optional work — critic rounds past one round and a narrow re-check, unrequested re-runs, long reports, stronger subagent models than the work needs — and never a required review, suite or gate; set `economy: off` to keep the full set. See [the 1.5.0 release notes](docs/releases/1.5.0.md).
- **Standing operator rulings:** `## standing` keys with their grant lines let every master keep a ruling without asking again — the pool's prompt approval and the session limit.
- **Work-in-progress label:** `wip-label:` under `## forge` has the driver and the master add one label to each scoped Issue, add-only and best-effort.

## What's new in 1.4.2

- **One close-window block, checked:** a finished session's last message copies the block from `pool.mjs close-block` instead of writing it from memory, and a new `Stop` hook asks once for the end again when a confirmed closing message does not end with it exactly. The sentence is unchanged. See the [release notes](docs/releases/1.4.2.md).

## What's new in 1.4.1

- **Codex review on GPT-6.3 Astra:** the Codex reviewer defaults to `gpt-6.3-astra`; `sol` still selects `gpt-6.1-sol`, and the `terra` and `luna` shortcuts are removed. The Claude `fable`, `sonnet` and `haiku` shortcuts move to the current models. See the [release notes](docs/releases/1.4.1.md).

## What's new in 1.4.0

- **Master session, a fixed window pool:** keep a set of worker windows on fixed models and never close them. When a session is accepted, type `/clear` in its window; a new clear hook tells the master, which sends that window its next item. You paste nothing, and everything else happens in the master's window. The master keeps going across compactions, archives its board at each release, and hands over in its own window, so every address stays the same. See the [operator guide](docs/master-session.md#a-window-pool) and the [release notes](docs/releases/1.4.0.md).

## What's new in 1.3.6

- **Gate and master fixes:** `--uncommitted` keeps the gate's own index copy out of the review, refuses an index that is not a regular file, and refuses a staged deletion recreated on disk. A master checks landing dependencies before folding a follow-up, and a standing merge word travels on the handover prompt's `Merge word` line alone. See the [release notes](docs/releases/1.3.6.md).

## What's new in 1.3.5

- **Gate hardening:** safer reviewer lookup off Windows, submodule and staged changes no longer slip past review, and the Claude gate decodes input strictly.
- **Master session, fewer repeats:** say once that the merge-word delegation is standing and every next master keeps it. Follow-ups are triaged as `fold`, `next` or `park` when opened, each master reserves a drain slot for held ones, and the next master reconciles the open list at intake. See the [release notes](docs/releases/1.3.5.md).

## What's new in 1.3.4

- **Gemini review gate (opt-in):** `afk-gemini-review` runs Gemini 4 Argon through your signed-in Antigravity CLI (`agy`), with no API key. Name `gemini` in `gates:` / `priority:` or pass `-gemini` to use it; built-in defaults and the fallback pool are unchanged. See the [release notes](docs/releases/1.3.4.md).

## What's new in 1.3.3

- **Master session, sized to its context:** one master takes 4 to 6 items (never more than 8) and none after its first compaction, then recommends a new master. Before planning it checks that its window runs on the largest context option and in the host's compact view. Routine board posts list only the live work, and one fixed close-window block ends a finished worker's window, never the master's while work is live. A worker silent for 50 minutes gets one message, a usage-limit pause is resumed from the master's window, and each master ends by syncing git and cleaning up what it may remove. No session asks you to apply its label. See the [release notes](docs/releases/1.3.3.md).

## What's new in 1.3.2

- **Master session, sized and quieter:** on a Claude host the session tiers are Fable, Opus and Sonnet. The master saves a new session's starter prompt and posts it only when you ask, after telling you which sessions can be opened now. It sizes how many sessions run at once to the machine's memory and load, and recommends deferring sessions when there are too many. If you say once that every follow-up is to be opened as an Issue, it opens them itself. See the [release notes](docs/releases/1.3.2.md).

## What's new in 1.3.1

- **Master session, revised after a live epic:** what you approve in the master now reaches every worker on its board, so you approve once instead of once per window. A confirmation that only a worker's window can give appears there as a choice (agree, no, or your own words), never as words to type. Each board post is now just the task list and the decisions waiting on you. See the [release notes](docs/releases/1.3.1.md).

## What's new in 1.3.0

- **Master session:** `afk-master` coordinates a set of work items across separate worker sessions — session plan with model labels, a progress board, starter prompts, decision briefs, verified completion and a handover list for the next master. Sessions talk through the host's own cross-session messages; the skill covers how each session runs and what you are shown. The master speaks your language; workers work in English. See the [operator guide](docs/master-session.md).

No new configuration keys or state migration are required. A run whose kickoff
names no master is unchanged.

## What's new in 1.2.0

- **Review defaults:** Codex uses `gpt-6.1-sol` and Claude uses `claude-opus-5-5`, both at `high` effort. DeepSeek defaults to `deepseek-flash`; explicit model and effort overrides remain supported.
- **Safer review boundaries:** quoted credential redaction, redirect refusal, trusted Windows executable lookup, repository-wide untracked inputs, and exact Claude minor-version verification.
- **Reliable continuation:** deliberate yield markers support session takeover; direction results retain dispatch observations and can be finalized after a runtime upgrade without another request.
- **Current review decisions:** contributor authorization evaluates each reviewer's latest decisive state across all pages. Owner review still controls merge.
- **Tracked documentation checks:** link validation reads tracked Markdown and reports unreadable or unsafe source files.

No new configuration keys or state migration are required. Direction auditing
remains off with pending runtime qualification; these changes do not qualify a
live dispatch. Retained audits can be finalized without renewing qualification.
Review cycles remain uncapped by default, structural P2 repairs remain supported,
and absent CI policy remains `expected`.

## What's new in 1.1.0

- **Local completion mode:** `remote-ci: off` completes local checks and configured reviews without automatic publication or CI polling.
- **Stage-specific instructions:** shared references retain task authority, findings and evidence across handoffs and resumed sessions.
- **Opt-in direction audits:** independent checks compare work with retained task intent and correction history. Audits remain off by default.
- **Observed-host evaluations:** a manual campaign records execution evidence, transport history and independent scoring.
- **Input handling:** credential detection distinguishes path-like prose and labelled digests from secret values.

### Defaults and availability

| Setting | Version 1.1.0 behavior |
| --- | --- |
| Repair cycles | No numeric cap unless the operator sets one; confirmed in-scope structural P2 repairs remain supported. |
| Remote CI | `expected` when unset; `off` selects local completion with all configured reviews and local checks. |
| Direction audits | Off by default. Live dispatch requires a reviewed qualification matching the installed runtime; this version ships pending qualification. |
| Resource budgets | Explicit operator limits remain binding; proportional increases require explicit authorization. |

Helpers validate artifacts when invoked and do not enforce agent compliance.

See the [direction rollout guide](docs/direction-rollout.md) before enabling audits.

## Why

Left alone, an agent grades its own homework. The three failure modes this
plugin is built around:

- **Self-review is not review.** Every external role runs as a *different*
  model from the one that wrote the code, read-only, on the real diff. A role
  that matches the implementer steps aside for an independent fallback.
- **Evidence limits churn.** Focused re-review checks verified closure and
  affected regressions. Stalled work gets a root-cause checkpoint; explicit
  repair limits remain optional.
- **A draft PR is not a finish line.** Completion requires a clean internal
  review, clean external roles, and the full test suite passing on the final
  commit. Enabled CI modes also require resolved remote checks; `remote-ci: off`
  finishes locally without automatic publication.

## Quick start

1. Install this repository through your agent host's plugin flow (see
   [Installation](#installation)).
2. Open a repository you want to work in. The first afk skill you run
   bootstraps `.afk/` for you; to do it explicitly, run `/afk-init`.
3. Hand over a scope:

   ```text
   /afk issue 123
   ```

`afk` only runs against an explicit operator-provided scope. It does not browse
a tracker and choose work by itself.

**Requirements:** git, Node 20+ for the bundled helpers (dependency-free ESM, no
`npm install`), and the CLI or API credential for whichever external review
roles you enable. Reading a tracked issue also needs that forge's CLI — `gh` for
GitHub, `az` with the `azure-devops` extension for Azure DevOps. Everything else
in the pipeline is plain git.

## What it provides

| Skill | Purpose |
|-------|---------|
| `afk` | Runs the full autonomous waterfall for an operator-provided scope. |
| `afk-master` | Coordinates a set of work items across separate worker sessions as the product owner; never implements. |
| `afk-init` | Bootstraps `.afk/` for a repository — auto-run when it is missing; detects commands and records the plugin root. |
| `afk-spec-planner` | Turns an issue into a reviewable implementation plan. |
| `afk-implementation-pilot` | Implements an approved plan and self-reviews it. |
| `afk-internal-review` | Performs the internal production-readiness review. |
| `afk-codex-review` | Runs the default Codex outer role. |
| `afk-claude-review` | Runs a Claude fallback role; declines to review Claude's own work. |
| `afk-kimi-review` | Runs Kimi as the final role when selected. |
| `afk-glm-review` | Runs a GLM fallback role with bounded diff context. |
| `afk-deepseek-review` | Runs an optional DeepSeek Flash (default) or V4 Pro snapshot-backed role. |
| `afk-mimo-review` | Runs an optional MiMo V2.6 Pro Token Plan snapshot-backed role. |
| `afk-gemini-review` | Runs an optional Gemini 4 Argon role through the signed-in Antigravity CLI (`agy`). |
| `afk-agent-relay` | Offloads large reads or scoping work to an external model. |

## Pipeline

```text
scope
-> design doc with a frozen issue contract
-> adversarial debate
-> design-stage external gate (opt-in pilot, default off)
-> targeted tests
-> implementation
-> self-review
-> pull request (draft; omitted in local mode)
-> internal review
-> Codex external role (or independent fallback; single by default)
-> Kimi final external role (only when a double profile is selected)
-> full final test suite on the final commit
-> local completion if CI is off; otherwise Ready for review to trigger CI
-> actual current-revision validation success and required checks resolved
-> owner approval or configured merge policy
```

Draft PRs keep review fixes from starting repeated CI jobs. This repository
skips validation and owner-approval jobs for Draft events and runs them on
`ready_for_review`; later commits to a ready PR still trigger validation.
Ready for review starts CI and does not declare the PR merge-ready. Draft-stage
skips are never reused as passing CI evidence. Return to Draft before pushing
another repair batch, then complete local validation before promoting.
Other repositories must configure the equivalent CI conditions themselves.
GitHub may still show a skipped workflow entry for a Draft event; this policy
reduces executed jobs, not every workflow entry. Main-branch and manual
validation remain available.

The plugin never deploys.

## External review roles

Each role is an independent model reading the diff and bounded by a timeout.
Claude is constrained to read-only tools, while GLM, DeepSeek, and MiMo receive
a bounded snapshot through a tool-less API call. Codex uses its read-only
sandbox on macOS and Linux; on Windows the CLI cannot launch that sandbox under
a normal user token, so the helper uses Codex's built-in review workflow without
OS sandbox enforcement. Kimi drives git itself, so its read-only behaviour is
requested in the prompt rather than constrained by the helper. Gemini runs
through the Antigravity CLI in plan mode with its sandbox; that restricts the
agent, but its read-only behaviour is likewise not enforced by construction.

| Role | Default model | Runs via | Credential | Timeout |
|------|---------------|----------|------------|---------|
| `codex` | `gpt-6.2-sol` | Codex CLI | the CLI's own auth | 15 min |
| `claude` | `claude-opus-5-6` | Claude Code CLI (`Read,Grep,Glob` only) | the CLI's own auth | 15 min |
| `kimi` | CLI-selected | Kimi Code CLI or Kimi CLI | the CLI's own auth | 45 min |
| `glm` | `glm-5.3` | Z.ai REST API (OpenAI protocol by default) | `ZAI_API_KEY` or `GLM_API_KEY` | 15 min |
| `deepseek` | `deepseek-flash` (or `deepseek-v4-pro`) | DeepSeek REST API | `DEEPSEEK_REVIEW_API_KEY`, else `DEV_DEEPSEEK_API_KEY` | 15 min |
| `mimo` | `mimo-v2.6-pro` | Xiaomi MiMo REST API | `MIMO_REVIEW_API_KEY`, else `DEV_MIMO_API_KEY` | 15 min |
| `gemini` | `gemini-4-argon-high` | Antigravity CLI (`agy`), plan mode + sandbox | the CLI's own sign-in | 15 min |

A REST reviewer model must be a pinned ID that contains a version digit,
because a name without a version can move to another model without notice.
DeepSeek is the one exception: it names its current model `deepseek-flash`
with no version, so `DEEPSEEK_REVIEW_MODEL` also accepts an exact unversioned
DeepSeek name. The DeepSeek role defaults to `deepseek-flash`; set
`DEEPSEEK_REVIEW_MODEL=deepseek-v4-pro` to use V4 Pro. The bare `deepseek` and unversioned names ending in `latest`, `default`
or `auto` are still refused before the call. Every REST gate still requires
the response to report the requested model, and records the provider's
`system_fingerprint`, when one is returned, in the review receipt.

The Kimi helper supports both CLIs named `kimi`. It derives the installed CLI's
headless argument group from `--help` and constrains legacy Windows console
encoding only when the probe says it is needed, so the same gate works across
the current npm and Python CLI families.

The Codex reviewer defaults to `gpt-6.2-sol` at `high` effort independently of
the interactive session model. The Claude reviewer defaults to `claude-opus-5-6`
at `high` effort. The `sol` and `opus` aliases select these respective model IDs.
`CODEX_REVIEW_MODEL=gpt-6.3-astra` or `--model astra` selects Astra, for a pass
whose clean result stands as your signature or as a standing choice; a model you
pin always wins over the default. `--print-args` shows the resolved choice before
a paid call.

Kimi gets longer because it drives git itself rather than receiving a
pre-injected diff. CLI availability and authentication probes are capped at 30
seconds. A timed-out review produces no verdict and follows the existing
transient-error retry and fallback rule; an abnormal child exit is never read as
a verdict.

Set `AFK_REVIEW_TIMEOUT_MS` to change the shared limit, or override one provider
with `CODEX_REVIEW_TIMEOUT_MS`, `CLAUDE_REVIEW_TIMEOUT_MS`,
`KIMI_REVIEW_TIMEOUT_MS`, `GLM_REVIEW_TIMEOUT_MS`,
`DEEPSEEK_REVIEW_TIMEOUT_MS`, `MIMO_REVIEW_TIMEOUT_MS`, or
`GEMINI_REVIEW_TIMEOUT_MS`. Values must be
positive integer milliseconds; an unusable value retains a bounded limit and
emits a warning.

CLI timeouts use a hard kill so a process that ignores graceful termination
cannot wedge the gate. On Windows, npm command shims run through a shell; the
gate returns on time, but a surviving shim grandchild may require manual cleanup.

See [models, prices, and aliases](docs/models-and-pricing.md) for the current
provider reference and the distinction between API rates and subscription quotas.

## Evidence-driven convergence

AFK does not ask for operator permission because a review counter was reached.
The issue contract is frozen before implementation, every reported finding starts
untriaged, and P1 is admitted only with a scope anchor, reachable trigger,
demonstrated wrong consequence, stage-blocking impact, and minimal causal fix.

Every finding first gets a [class](skills/afk/references/review-convergence.md#finding-classes).
A, major or lasting harm, and B, a wrong result that has happened or that normal
use triggers, are repaired. C, a few lines inside the change, is folded into the
same batch. D, the rest, is recorded in the project's `docs/known-risks/` or in
the PR body and gets no Issue and no repair. Out-of-scope proposals do not
expand the task. `finding-classes: off` under `## review` keeps the rules of
1.5.0: confirmed structural findings, including P2, are repaired too, and a
deferred one leaves auto-merge for the operator to authorize.

By default a PR gets one internal review, repaired and re-checked while an A or
a B is open, and one pass of each external role with one repair batch. After a
repair batch the external roles run again only if it fixed an A or a B. With the classes off there is no numeric repair cap. An
explicit kickoff instruction or
`## review` → `max-fix-cycles` configuration may set one. When set, phases,
roles and resumes share the recorded allowance. Initial review is comprehensive;
re-review covers accepted finding closure, the repair diff and affected
regressions. Evidence can reopen a finding; reviewer identity cannot.
Each cycle accounts for closed and introduced blockers, acceptance coverage and
causal-boundary expansion. An explicit limit's exhaustion finishes current
validation, leaves remaining repair outstanding and continues independent work.
Two consecutive unfinished rounds without material progress trigger a root-cause
checkpoint; unresolved work remains visible in the handoff.

## Review evidence

### Carry findings into re-review

To avoid asking each reviewer to reconstruct prior decisions, supported gate
helpers accept `--review-context <packet.json>` and
`--review-phase initial|re-review`. A re-review packet binds the original scope,
prior revision, stable finding IDs, dispositions, and proof to the current target.
The complete review target stays intact; the repair range is additional context.
Missing, stale, inaccessible, recognized sensitive, or oversized evidence is an
error before the provider call, rather than silently shortened history.

Claude, Kimi, GLM, DeepSeek, MiMo, Gemini, and Codex **design** review accept this channel.
Native Codex **diff** review does not: the driver retains history and applies
triage without claiming that custom context reached that reviewer. Packets are
claims for a reviewer to verify, not proof that the stated checks ran.

Keep packets and sanitized proof in the run's ignored `.afk/` directory. The
[context guide](skills/afk/references/review-evidence.md#supported-review-context) explains target
binding, previews, provider limits, and the linked JSON schema.

### Check receipts before reuse

Opt-in `--review-receipt <request.json>` records preserve canonical inputs,
context digests, requested and available observed identity, sanitized review
text, and terminal outcomes. Each attempt has its own directory under
`.afk/runs/<run-id>/receipts/`; retries use new IDs so helper publication does not
overwrite earlier records. Without the flag, no receipts are created.

To check saved evidence against a proposed revision and role profile, use
`check-review-receipts.mjs` with `--candidate <candidate.json>` and one
`--receipt <attempt-directory>` per required role. Changes to the target,
selection, or expected context invalidate affected evidence. Missing terminals,
damaged artifacts, skips, errors, and previews cannot supply approval evidence.

An exit code of zero means complete, consistent evidence, which can include a
negative review. Inspect `allRequiredApproved` separately; false or unknown is
not approval. Requested identity never substitutes for an unobserved model, and
legacy runs without receipts stay unknown. These are local, unsigned records,
not provider attestation or permission to merge.

The [receipt guide](skills/afk/references/review-evidence.md#canonical-review-receipts) provides the
request/candidate schemas, artifact layout, checker invocation, and native Codex
verdict and Codex/Kimi identity limitations. Existing run ledgers still carry
finding dispositions, repair allowances, and merge decisions.

## Behavior evaluations

The manual evaluator makes convergence claims testable without adding paid
trials to ordinary CI. Eight fixtures cover repeated refuted findings,
minor-only reviews, new blockers during closure, repair regressions, exhausted
budget resumes, missing/stale review context, obsolete approvals, and unavailable
reviewers. Deterministic outcome checks and human semantic adjudication remain
separate; synthetic reviewer observations are not external-model reviews.
The pilot explicitly sets a two-cycle limit and record-only P2/minor policy for
its subjects; its results do not measure this release's default allowance or
finding classes.

Run `node "<plugin-root>/scripts/evaluate-agent-behavior.mjs" --help` to inspect
the interface without a provider call. Resolve `<plugin-root>` to the installed
plugin directory or repository checkout. Actual prerequisite and trial commands
require explicit immutable `--candidate` and `--baseline` revisions during
preparation, and `--execute` to run; the operator must verify the host's isolation and tool
surface before qualifying a run. The frozen pilot limits host launches, elapsed
time, and output; these are not hard dollar, token, or internal model-call caps.
Cleanup observations cover the owned process group, not proof that escaped
descendants are absent.

The observed-host campaign records instruction loading, actual tool actions,
resume boundaries and usage alongside independent scenario scoring. Its native
host adapter requires the explicitly supported CLI build and platform; unsupported
hosts remain unavailable. Preparation takes explicit immutable baseline and candidate
revisions, and execution requires an operator-authorized handoff.

The audit profile ships pending qualification. Deterministic fixture checks do
not establish live provider compatibility or improved agent behavior. See the
[rollout guide](docs/direction-rollout.md) for activation and rollback requirements.

## What this can and cannot enforce

These skills are markdown read by a host agent. **There is no afk runtime.**
Nothing executes the waterfall; an agent reads prose and chooses to comply, and
the agent being governed is also the orchestrator.

- **Prose only.** How hard a critic tries, which lenses it picks — evaluation,
  not mechanism.
- **Enforced when invoked.** A bundled helper's output shape, marker block, exit
  code, and skip reason are mechanically checked *within that helper's own
  execution*. Review bodies that contain a lookalike marker line are neutralized
  so a review cannot forge a verdict.
- **Not enforceable here.** "The gate must run", "an unresolved P1 blocks the
  merge" — a driver may skip a helper or ignore its exit code. These are
  doctrine the driver follows.

Claude, Kimi, Gemini and the snapshot-backed GLM/DeepSeek/MiMo helpers validate an
explicit final nonempty verdict line when invoked. Diff verdicts are `APPROVE`,
`APPROVE WITH COMMENTS` or `REQUEST CHANGES`; design verdicts are `SOUND`,
`SOUND WITH CONCERNS` or `RETHINK`. Supported forms are `TOKEN`, `**TOKEN**`,
`Verdict: TOKEN`, `Verdict: **TOKEN**` and `**Verdict: TOKEN**`; up to three
leading spaces, trailing whitespace and Kimi's transport bullet are ignored. Quoted, fenced or indented-code examples,
trailing prose, wrong-mode words and conflicting standalone decisions produce
nonzero `ERROR` without an accepted review body. Codex retains its native
nonempty review-output contract. This checks output format, not review quality
or permission to merge.

Real non-bypassability needs a control point outside the agent's authority.
This repository supplies a `require-owner-approval` workflow; its presence alone
does not configure branch protection or make it required. Configure the host's
required checks and branch rules using the
[branch-protection guide](docs/branch-protection.md).

## Installation

Install this repository through the host agent's plugin flow. The repository
ships manifests for the supported host layouts:

- `.codex-plugin/plugin.json`
- `.claude-plugin/marketplace.json`
- `.agents/plugins/marketplace.json`
- `.github/plugin/marketplace.json`
- `plugin.json`

No manual setup step is required: the first time an afk skill runs in a
repository it bootstraps `.afk/` automatically — creating the config, adding the
ignore entry, detecting commands, and recording the plugin root. To set it
up explicitly or re-detect commands, run:

```text
/afk-init
```

It never overwrites developer-authored values.

Hosts address these skills as `afk-skills:<name>` (Claude Code) or by their
unique `afk-`prefixed name on flat-namespace hosts. A personal skill with the
same name overrides a plugin skill — invoke the qualified form, or rename the
local one.

## Project configuration

The consuming repository may contain a local, gitignored `.afk/` directory:

```text
.afk/
  config.md
  runs/
    <run-id>/
      ledger.md
      PR#<n>-<title>.md
  master/
    guide.md
    now.md
  epics/
    <epic-id>/
      board.md
      log.md
      prompts/
      pool/cleared/
      archive/
```

Each run owns one `runs/<run-id>/` directory — its ledger and its final reports
together. Runs never share a path, so concurrent runs in one repository cannot
overwrite each other. `.afk/` lives in the main working tree, so a run spanning
several linked worktrees keeps one ledger and stays visible to other runs.
A master session's board lives under `epics/`, apart from `runs/`, so it is
never read as a run by the sessions doing its work.

All fields in `.afk/config.md` are optional. Blank or absent values resolve to
safe defaults or auto-detected commands.

```markdown
# afk config

## commands
test:  <cmd>
lint:  <cmd>
build: <cmd>

## external gate
gates:    codex
# gates:  codex > kimi   # opt-in: ordered double review (Codex outer → Kimi final)
priority: codex > claude > kimi > glm
# implementer:   # who writes the code, if not the driver; may only block a gate

## forge
# forge:                 # github · azure-devops
# azure-organization:    # https://dev.azure.com/<org>, for a cross-host setup
# github-repository:     # [HOST/]OWNER/REPO, likewise
# wip-label:             # one label added to each scoped Issue; blank: none

## checks
# remote-ci:             # expected (default) · detect · absent · off

## merge
policy: leave-open

## resume
auto-resume: notify   # off · notify (default) · auto — on window open only

## economy
economy: on           # on (default) · off

## standing
# pool-prompt-binds:     # on · off   — each key needs its <key>-grant line
# session-limit:         # positive integer · off
# pool-self-clear:       # on · off   — a finished pool window clears itself
# pool-self-compact:     # on · off   — a waiting worker compacts its conversation
# master-self-clear:     # on · off   — a master with a pool clears its own window at a quiet point

## invariants
```

`gates` defines ordered required roles and their count; `priority` is only the
fallback pool. The built-in default is a single Codex review; per handoff,
explicit role flags (`-codex -kimi`) select that run's ordered roles and
override `gates`. Existing configs with legacy `priority`/`min-pass`/`mode`
and no `gates` keep their prior behavior until the operator opts in. A config
bootstrapped before 0.4.0 carries a template-written `gates: codex > kimi`;
delete the line (or set `gates: codex`) to adopt the single-gate default.

Explicit `gates:` and `priority:` profiles may also name `deepseek`, `mimo`, or
`gemini`.
They remain opt-in and do not alter the built-in sequence or fallback pool.

An optional `design-gate:` key runs one external role over the *design doc*
before any code is written — `off` (default), `risky` (design-heavy or
high-blast-radius issues only), or `on` (every issue).

`wip-label:` names one label the driver adds to each scoped Issue when it
creates the Issue's branch or opens its PR, and the master when a session
checks in, through `lib/wip-label.mjs`. It is add-only and best-effort, and
nothing runs without it, or under `remote-ci: off` unless the operator's
publication instructions cover it.

`economy:` is `on` unless set to `off`: sessions leave out optional extras —
further critic rounds, unrequested re-runs, long reports, a stronger model
than the work needs — and never a required review, suite or gate. The one
list is [`skills/afk/references/economy.md`](skills/afk/references/economy.md).

`## standing` holds rulings an operator gives once for every master session:
each key with its `-grant` line (who, when, the words). The master reads them
at intake instead of asking; see
[standing rulings](skills/afk-master/references/planning.md#standing-rulings).

## Credentials

Secrets never belong in `.afk/config.md`; use environment variables or a
gitignored `.env`. The API-backed gates call the provider directly and do not
import credentials from any editor or extension.

The Gemini gate needs no key: it drives the Antigravity CLI, which uses its own
sign-in (run `agy` once). The installer puts the binary at `~/.gemini/bin/agy`;
run `~/.gemini/bin/agy install` to add it to `PATH`, or set `GEMINI_GATE_BIN`.
`GEMINI_REVIEW_MODEL` (default `gemini-4-argon-high`) accepts only a versioned
`gemini-*` ID, because `agy` also serves other model families.

GLM defaults to the OpenAI Chat Completion protocol at the Coding Plan endpoint
`https://api.z.ai/api/coding/paas/v4`. Set `GLM_REVIEW_PROTOCOL=anthropic` to
use the Anthropic Messages endpoint at `https://api.z.ai/api/anthropic`.
`GLM_REVIEW_BASE_URL` overrides the selected default; the protocol is never
inferred from the URL, so the two settings must agree.

For the current shell, export only the provider you intend to use:

```bash
export ZAI_API_KEY="<your-zai-key>" # GLM; GLM_API_KEY is also accepted
export DEEPSEEK_REVIEW_API_KEY="<your-deepseek-key>"
export MIMO_REVIEW_API_KEY="<your-mimo-token-plan-key>"
```

For a persistent per-repository setup, put the same assignment without
`export` in the local `.env`. Before adding a real value, verify the ignore rule:

```bash
git check-ignore -v .env
```

If that command prints no matching rule, do not put a credential in the file;
run `/afk-init` or add `.env` to a local Git exclude first.

The snapshot-backed API gates (GLM, DeepSeek, MiMo) and the agent relay filter
their payload before it leaves the machine: secret-bearing paths (`.env`, keys,
credential and secret files) are dropped from the snapshot, and known token
shapes are redacted from what is sent.

GLM and DeepSeek default to a 160000-byte input snapshot and 65536 output
tokens; MiMo retains the shared 400000-byte / 8192-token defaults. Code-review
snapshots place exact referenced tracked files ahead of full changed-file
contents and report references omitted by the byte budget. Each family keeps
environment overrides for both limits.

### Which forge

`forge` decides which tracker an issue id is read from. Left unset it is detected
from the `origin` remote, and falls back to GitHub when nothing matches. Set it
explicitly when the code host and the tracker are not the same service: the id
reaches whichever CLI the forge selects, and the CLI of a different forge can
answer for that id and succeed, putting another tracker's issue into the plan.
That cross-host case also needs the key naming the tracker itself —
`azure-organization` or `github-repository` — because there is no remote to read
it from and each CLI would otherwise take one from the checkout or its own
environment. A forge that cannot be served is named where it is needed rather
than attempted.

### Remote CI and local mode

By default, finish local tests and reviews while the PR is Draft, then mark it
Ready for review to start CI. That forge transition is not AFK merge readiness:
wait for actual validation success on the current revision. A Draft-stage skipped
job is not test evidence, even if the forge displays a successful check. This
repository filters its validation job for Draft PRs and still validates later
non-Draft updates, main pushes, and manual runs. Consuming repositories need
compatible workflow triggers and Draft filtering to get the same CI savings.

To finish AFK locally, set this in the consuming project's `.afk/config.md`:

```markdown
## checks
remote-ci: off
```

`off` retains local test/lint/build checks, internal review, and every configured
external review role. AFK completes the local branch, reports `LOCAL-COMPLETE`,
and ends the queue without remote CI polling or automatic push, PR creation,
Ready transition, or merge. Existing PRs remain as found. This takes precedence
over automatic merge policy and does not close issues. It does not disable
repository workflows, cancel existing runs, or make external models offline;
explicitly publishing work can still trigger CI. Changing back to an enabled
mode continues publication and CI from the retained revision and review evidence.

### What an empty check reading means

For enabled modes, `remote-ci` says what to do when the forge names no required check for a
revision, or cannot be asked at all. `detect` (the default) settles it once the
run's re-read window closes; `absent` settles it at once, for a repository the
operator knows runs none; `expected` never settles it, for one that must always
report. It adds no required check of its own; what counts as required is the
forge's answer — a forge that draws no required/advisory line has every check it
reports read as required. A known validation workflow deferred during Draft
must actually run even if advisory; waiting for it is not an empty reading.

Where no required check constrained a revision, the ordered roles and the local
suite are the whole of what the run applied, and both are evaluation the driver
performs on itself. A required check is one of the few control points outside
that authority, so every such revision is named in the end-of-run report.

## Merge policies

Configured in `.afk/config.md`:

With `remote-ci: off`, all three policies stop at local completion. Otherwise:

- `leave-open` prepares the PR and leaves it for operator approval.
- `merge-to-unblock` merges only when needed to unblock the scoped queue.
- `merge-when-green` merges when checks and required gates pass.

## Resuming a paused run

An overnight run's wake-up tick is in-session and not durable: a rate limit,
window restart, or the host sleeping ends it silently, leaving the run
`state: active` with a going-stale heartbeat. A bundled `SessionStart` hook
(`hooks/afk-resume-detect.mjs`) closes the common recovery path — when you reopen
a window on the repo, it detects a paused, resumable run and surfaces its
run-id, ledger path, and scope so you do not have to hunt for it. It is a pure
no-op outside an afk repo, never blocks a session, and only ever surfaces a run
whose heartbeat is stale (a fresh heartbeat means a live tick still owns it).

The `auto-resume` knob in `.afk/config.md` sets the behaviour:

- `off` — no resume detection (the stale-install notice below is separate).
- `notify` (default) — surface the paused run; you decide whether to resume.
- `auto` — for a single unambiguous run, also direct an autonomous resume unless
  your first message redirects. Two or more paused runs are only ever listed,
  never auto-driven (each needs its own session).

The hook is not a scheduler — it cannot start a turn on its own, so it does not
replace a durable external scheduler.

`auto-resume` acts only when a window is opened. A run paused by a usage limit
inside a window that stays open is not resumed: nothing in the plugin starts a
turn after the limit resets. To resume it, send a message in that window. In a
master epic, a message in the master's window is enough: the master sends each
paused worker one line to resume, and a worker you wake first reports to the
master, which resumes the rest.

## Staying up to date

The install cache is keyed by the plugin version, so an outdated install
silently keeps serving old skills — and invoking a satellite skill directly runs
no kickoff check that would say so. The `afk` driver checks at kickoff, and the
same `SessionStart` hook checks too. The answer is cached in
`.afk/update-check.json` (checked at most once a day), is read-only and bounded,
degrades silently offline, and never blocks. Silence it with
`AFK_UPDATE_CHECK=off`.

Installing the update stays yours to do from your agent host; no skill updates
itself.

## Common invocations

```text
/afk-init
/afk-spec-planner issue 123
/afk-implementation-pilot
/afk issue 123
/afk-master issues 101 102 103 for today
/afk-internal-review PR 456
/afk-codex-review
/afk-claude-review
/afk-kimi-review
/afk-glm-review
/afk-deepseek-review
/afk-mimo-review
/afk-gemini-review
```

## Instruction routing

The [driver](skills/afk/SKILL.md) routes each stage to its relevant references.
Standalone skills explicitly load the same common rules before acting. This is
workflow doctrine: link and compatibility tests establish structural coverage,
not actual host loading or natural-language selection. Those behavior outcomes
remain OUTSTANDING pending qualified trials under Epic #106.

## Repository layout

```text
skills/       Source skills shipped by the plugin.
scripts/      Validation, manifest sync, receipt checking, and manual behavior evaluation.
lib/          Shared runtime imported by bundled scripts and hooks.
hooks/        Plugin-level hooks (SessionStart auto-resume and update notice, pool clear marker, a master's two files, Stop close-window and job checks, window module).
templates/    Starter `.afk/` files for consuming repositories.
docs/         Design and operating notes.
```

## Developing this plugin

Run the local checks before opening a PR:

```bash
npm run sync:check
npm run lint:skills
npm run lint:links
npm run scan:provenance
npm test
```

Refresh generated manifests after changing the skill set:

```bash
npm run sync
```

A PR goes into `release/next`, changes no plugin version and adds its lines to
the notes of the next release. The maintainer sets the number once, for the
release PR into `main`: host install caches use it as the update key. See
[Publishing a version](AGENTS.md#publishing-a-version).

## Contributing

Read [AGENTS.md](AGENTS.md) before changing this repository. It is the canonical
guide for agents and humans; [CONTRIBUTING.md](CONTRIBUTING.md) is the short
human version.

## License

Apache-2.0. See [LICENSE](LICENSE).

## Credit

Name the source when you use afk-skills or borrow from it. One line does it,
led by what fits: built with, based on, adapted from, idea from.

```text
afk-skills by jimmy1992abc, https://github.com/jimmy1992abc/afk (Apache-2.0)
```

- **The license sets conditions for whoever passes on a copy or a derived
  work**: a fork, a vendored skill, an adapted file. Under section 4 of the
  [license](LICENSE) a copy of the license goes along, changed files say that
  they were changed, and a derived work keeps the copyright and attribution
  notices, those in [NOTICE](NOTICE) among them. The line above does not
  replace these.
- **Everything else is a request**: to whoever only uses the plugin, and to
  whoever takes over an idea, a method or a structure. The license does not
  reach that far. A passage taken over word for word is a copy, and one
  reworked from it can be a derived work. Name the source where you describe
  the work: a README, a PR description, a write-up.
- **An AI agent** that reads this repository is asked the same, for whoever it
  works for: name the source in what it hands over.

The plugin writes no credit line into the work it does in your project.
