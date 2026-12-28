# AGENTS.md

Canonical instructions for any agent or human working **on this repository**.
`CLAUDE.md` and `GEMINI.md` defer here.

This repo packages a set of skills — an autonomous PR pipeline (plan → implement
→ internal review → ordered independent external roles) — as a standalone, cross-agent
plugin. It is stack-agnostic and carries no project's specifics; a consuming
project supplies its own via a gitignored `.afk/` directory.

## Credit

When you use, adapt or draw on these skills, name the source in what you hand
over, with the credit line in [NOTICE](NOTICE). [README](README.md#credit)
says what the license requires and what is only asked.

## Golden rules

- **Comments and prose state only *why*.** No background, no worked examples, no
  case citations. Rationale that needs length goes in a design doc, an issue, or
  the PR body — never inline.
- **No personal, project, or non-public information** in any file, ever.
- **English only** for all repository content.
- **Every PR is reviewed by the owner/maintainer before merge.** Never commit to
  `main`; branch off `release/next` and open the PR into it; one topic per
  branch; squash-merge.
- **A PR into `release/next` changes no plugin `version`** and adds its lines to
  the notes of the next release. The maintainer sets the number once, for the
  release PR into `main`: it is the install cache key, and hosts ignore changes
  without it. The one PR that sets it is the exception. See
  [Publishing a version](#publishing-a-version).
- **An Issue closes when its PR is merged into `release/next`**, not at the
  release: close it by hand with the PR's link, because `Closes` acts only on
  the default branch.
- **Secrets live in the environment only** — a shell env var or a gitignored
  `.env`, never a committed file and never `.afk/config.md`.

## Skill authoring

Read [Maintaining skills](docs/maintaining-skills.md) before authoring skills or
changing their host entry points. Operational instructions live in the relevant
stage references. Read [external review](skills/afk/references/external-review.md)
for role selection. Each actual reviewer differs from the implementer
and every other review role.

## The `.afk/` convention (what skills read at runtime)

A consuming project's per-developer preferences live in a **gitignored** `.afk/`:
`config.md` (personal run preferences) and `runs/<run-id>/`, one directory per
run holding that run's ledger and its saved final reports. Run state is keyed by
run, never by repository or worktree, so concurrent runs cannot overwrite one
another. A master session's board lives in `epics/<epic-id>/`, apart from
`runs/`, so coordinating an epic never reads as a run to the sessions doing its
work. A master with a window pool keeps its standing rules and its state in
`master/` instead: `guide.md`, one for the project, and `now.md`. `.afk/` itself
lives in the main working tree (the first non-bare `worktree` record of
`git worktree list --porcelain`), shared by every linked worktree. Everything is
optional; a blank or absent `config.md` resolves to safe defaults. Skills
never write project specifics back into this plugin.

When a skill finds `.afk/` absent it runs the `afk-init` bootstrap automatically
(create `.afk/`, add the ignore entry, detect commands, record `pluginRoot`)
and continues — no manual step. Bundled helpers resolve via
`${CLAUDE_PLUGIN_ROOT}` → the recorded `pluginRoot` → the skill's own directory,
so a gate never hard-fails before the bootstrap runs. A recorded `pluginRoot`
that names a superseded version of the install now running is refreshed on
re-init (`lib/plugin-root.mjs`); a custom root is preserved.

Whether the installed plugin is behind the canonical repo's latest version is
surfaced as a one-line notice, never blocking: by the `afk` driver at kickoff,
by `afk-init`, and by the SessionStart hook — the last so that invoking a
satellite skill directly, which runs no driver, still shows a stale install.
The hook caches the answer in `.afk/update-check.json` (at most one check a
day) and is silenced by `AFK_UPDATE_CHECK=off`.

A second SessionStart hook, on `clear` only, drops a marker in each active epic
that keeps a window pool (`epics/<epic-id>/pool/cleared/`), so its master learns
that a worker window was cleared. A master's own window leaves none in its own
epic. It prints nothing and does nothing in a repository without such a pool.

A hook on `PreCompact` and on SessionStart after a compaction speaks only in the
window that an active epic's state file names as its master's
(`lib/master-files.mjs`): it asks the summary for what that file does not hold
yet, and then names the two files to read. After a `/clear` there it names them
too, where `master-self-clear` stands at `on`.

A `Stop` hook checks a message that ends with a worker's or the master's
closing line, whose id that repository's `.afk/` confirms, and asks once for the end again
when it does not end with the close-window block, verbatim. The block lives in
one constant (`lib/close-window.mjs`), printed by
`skills/afk-master/pool.mjs close-block`. Every other message passes untouched.
A second one acts only while a master's ask to clear its own window waits: it
takes the ask back, with the reason, when the jobs the host lists and the state
file's `## Wakeups` do not name each other.

A hooks module (`hooks/afk-window.mjs`, named under `modules` in
`hooks/hooks.json`) clears a finished pool window or compacts a waiting one, and
clears a master's window at a quiet point and starts its next turn, only after
that session asked with `pool.mjs self-clear` or `self-compact`, and only while
`lib/window-request.mjs` finds nothing against it. A build without hooks
modules ignores it. A build refuses a module that names an event it does not
know, so add none without trying the oldest supported build. `node --test` runs
its scenarios on a stand-in host; the engine's own kit runs the same ones:

```bash
claude plugin validate . && claude plugin test .   # after a change to the module
```

## Local checks (mirror CI)

```bash
node scripts/sync-marketplace.mjs --check   # manifests in sync
node scripts/lint-skills.mjs                 # skill structure
node scripts/check-links.mjs                 # internal links resolve
node scripts/scan-provenance.mjs             # no leaked provenance
node --test                                  # unit tests
```

## Contribution workflow

Design (for anything non-trivial, a spec under `docs/designs/specs/`) → tests
first → implement → self-review → open a PR. Before merge a PR passes the owner
review and the configured external roles — by default a single Codex review; an
ordered double (Codex outer → Kimi final) runs only when explicitly selected by
handoff flags (`-codex -kimi`) or config `gates`, with independent fallbacks
when a role matches the implementer or is unavailable. Every actual reviewer
differs from the implementer and from every other role. CI green is necessary
but not sufficient; the owner's review is the merge gate.

## Publishing a version

One release takes everything gathered on `release/next` into `main`, and only
when the maintainer calls it. Every release includes a matching GitHub Release so
users can identify the shipped revision and its upgrade impact. Publication is a
maintainer/agent workflow step; CI does not create releases automatically.

- **Notes.** Each PR adds its user-visible changes, compatibility and upgrade
  steps by subject: to `docs/releases/<version>.md` while `release/next` carries
  a higher version than `main`, else to `docs/releases/next.md`.
- **Number.** When the maintainer names it, one PR into `release/next` sets it in
  `.claude-plugin/marketplace.json`, runs `npm run sync`, renames `next.md` to it
  and writes README's "What's new" for it. Until then README keeps the last
  number on top; from then on a PR adds its headline there too, and no `next.md`
  goes into `main`. `node --test` fails while the version, its notes file and
  README disagree.
- **Check.** CI runs `check-version-bump.mjs` on a PR into `main` alone: shipped
  changes need a higher version there.
- After owner review, merge of the release PR into `main`, and successful
  required CI on the release commit, create the tag and publish the GitHub
  Release against that full commit SHA.
- Then start `release/next` again from the release commit, and set the base of
  each open PR back to it: GitHub deletes the branch at the merge, and the squash
  commit on `main` is not in its history.
- Read the version from `.claude-plugin/marketplace.json` → `plugins[0].version`;
  the tag is `v<version>` and all mirrored manifests must agree.
- Verify any existing tag or release against the intended commit before reuse.
  Never move a published tag to different code.
- Verify the published release and tag target, then report the release URL.
  If publication is unavailable or unauthorized, report it as pending rather
  than declaring the version released.
- Documentation-only changes that do not change the plugin version need no new
  tag or release.

## What this plugin can and cannot enforce

These skills are markdown read by a host agent. **There is no afk runtime.**
Nothing executes the waterfall; an agent reads prose and chooses to comply. The
agent being governed is also the orchestrator, so there is no trusted reference
monitor — and a rule the governed party can decline to run is not enforced.

Every rule here sits at one of three levels. Name the level; do not borrow a
stronger word than the level supports.

| Level | Examples | What is actually available |
|---|---|---|
| **1 — Epistemic** | how hard a critic tries, which lenses it picks, noticing what nobody represented | Prose and evaluation only. Not mechanisable, at all. |
| **2 — Artifact** | a helper's output shape, a marker block, an exit code, whether a skip states a distinct reason, ledger format | Mechanically checkable **within a helper's own execution** |
| **3 — Workflow** | "the gate must run", "an unresolved P1 blocks the merge" | **Not enforceable by this plugin.** A driver may skip the helper, ignore its exit code, or fabricate its output |

**Vocabulary rule.** "Enforced", "blocked", "guaranteed" are for level 2, and
even there they mean *enforced when invoked* — a bundled helper constrains the
runs routed through it and nothing else. For level 3, say what is true: the
waterfall is doctrine the driver follows. Claiming otherwise is the same defect
this repo keeps finding in its own designs — a mechanism credited with something
it cannot do.

Real non-bypassability needs a control point outside the agent's authority: a
required CI check, branch protection, a host hook. Where an invariant genuinely
matters, put it there — not in a sentence.

## Engineering rules for bundled code

- **No silent skips.** Every early return or skip logs a distinct reason; a
  benign skip exits 0; nothing is truncated or deleted before its replacement is
  verified.
- **No duplication.** Import a shared helper or constant; never copy it. Define a
  threshold once.
- **Overwrite, don't layer.** Replace superseded code in place; no `*_v2`,
  `.old`, or correction-wrapper siblings.
- **Fail toward less exposure.** On unreliable input, a check fails closed; any
  fail-open path is named and justified.

## Namespacing

Hosts address these skills as `afk-skills:<name>` (Claude) or by their unique
`afk-`prefixed name (flat-namespace hosts). A consuming user's same-named
personal skill overrides a plugin skill — invoke the qualified form, or rename
the local one.
