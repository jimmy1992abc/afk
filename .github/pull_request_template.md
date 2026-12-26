## Summary

<!-- What changed and why. -->

## Test plan

<!-- Commands run and their results. -->

## Checklist

- [ ] Comments and prose state only *why* (no background, examples, or cases)
- [ ] No personal, project, or non-public information
- [ ] `node scripts/sync-marketplace.mjs --check` is clean
- [ ] `node --test` is green
- [ ] Into `release/next`: plugin `version` unchanged, user-visible changes added
      to the notes of the next release
- [ ] After the merge into `release/next`: the issue is closed by hand with this
      PR's link
- [ ] Release PR into `main` only: the maintainer's version is set and post-merge
      GitHub Release publication assigned
