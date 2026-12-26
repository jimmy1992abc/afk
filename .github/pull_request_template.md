## Summary

<!-- What changed and why. -->

## Test plan

<!-- Commands run and their results. -->

## Checklist

- [ ] Comments and prose state only *why* (no background, examples, or cases)
- [ ] No personal, project, or non-public information
- [ ] `node scripts/sync-marketplace.mjs --check` is clean
- [ ] `node --test` is green
- [ ] Into `release/next`: user-visible changes added to the notes of the next
      release, plugin `version` unchanged unless this PR sets the number the
      maintainer named
- [ ] The issue to close by hand after the merge into `release/next` is named above
- [ ] Release PR into `main` only: the maintainer's version is set and post-merge
      GitHub Release publication assigned
