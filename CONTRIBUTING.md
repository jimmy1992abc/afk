# Contributing

Thanks for helping improve this plugin. [`AGENTS.md`](AGENTS.md) is the canonical
guide; this is the short human version.

## Ground rules

- Comments and prose state only *why* — no background, examples, or cases.
- No personal, project, or non-public information in any file.
- English only.
- Secrets live in the environment, never in a committed file.

## Making a change

1. Open an issue describing the change, or comment on an existing one.
2. Branch off `release/next` (never commit to `main` directly); keep one topic
   per branch.
3. For anything non-trivial, add a design spec under `docs/designs/specs/`.
4. Write or update tests, then the code.
5. Run the local checks below until clean.
6. Open a Draft PR into `release/next` using the template. Leave the plugin
   `version` as it is and add what a user would notice to the notes of the next
   release, as [Publishing a version](AGENTS.md#publishing-a-version) says. Keep
   repair batches Draft until local validation and the required reviews are
   clean, then mark Ready for review to trigger CI. Wait for the current
   revision's CI runs before declaring merge-ready.
7. After the merge, close the issue by hand with the PR's link: `Closes` acts
   only on the default branch.

The maintainer sets the version once per release, for the release PR from
`release/next` into `main`, and says when that is.

## Adding or editing a skill

See `AGENTS.md` → *Authoring or editing a skill*. In short: one directory under
`skills/` with a `SKILL.md`, `name` matching the directory and the `afk`/`afk-`
convention, bundled scripts invoked via the resolved plugin root, then
`node scripts/sync-marketplace.mjs` to refresh the manifests.

## Local checks

```bash
node scripts/sync-marketplace.mjs --check
node scripts/lint-skills.mjs
node scripts/check-links.mjs
node scripts/scan-provenance.mjs
node --test
```

## Review and merge

Every PR is reviewed by the owner/maintainer and passes its configured
external roles before merge. By default that is a single Codex review; an
ordered double — Codex outer, Kimi final — runs when explicitly selected by
handoff flags (`-codex -kimi`) or config `gates`. Independent fallbacks
replace a provider that implemented the change or cannot run. PRs are
squash-merged. CI must be green, but a green CI is not by itself approval to
merge.

Read [external review](skills/afk/references/external-review.md) for role selection;
the owner/maintainer retains merge approval.
