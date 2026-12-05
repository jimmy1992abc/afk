# Gemini review gate integration

## Compared revisions

- Canonical base: `6e98cd5` (1.2.0).
- Parallel source: `2cc8960` from [the parallel repository](https://github.com/AlvinShenSSW/afk).
- Common ancestor: `735f5a1`. Parallel commits through `2958304` were already
  integrated by 1.0.0–1.2.0; this record covers the two later commits.

| Source commit | Change | Disposition |
| --- | --- | --- |
| `6d0bca4` | feat(gates): add an optional Gemini review gate defaulting to Gemini 4 Argon (#144) | Family registration and selection rules adopted. The REST transport and the snapshot gate's effort descriptor are superseded by `2cc8960` and never shipped here. |
| `2cc8960` | feat(gates): run the Gemini review gate through the Antigravity CLI (#146) | Adopted in its final form with its tests. |

## Integration-specific corrections

- Version is this repository's 1.3.4, not the parallel 1.4.0/1.4.1. Imported
  design documents keep their original version and issue references as history.
- The models reference records the Gemini selection.
- Review hardening, which supersedes the imported design where they differ:
  - New files travel in the prompt with the diff, within the byte budget. A
    binary change, or a binary or unreadable new file, is an error.
  - The diff, new files and a design are decoded strictly: content that is
    not valid UTF-8 is an error, never an altered copy.
  - Every target, a design included, is reviewed from the worktree root.
  - Only a shell's own no-such-command naming exactly the launcher file,
    extension included, is a skip; a missing dependency, such as a shim's
    `agy.exe`, is an error.
  - The stream must open with an `init` event, hold only `init`,
    `step_update` and `result` objects, and end with its one `result`. Every
    `init` event must name the requested model, not only the first. These are
    checked before any skip. A session that ran (any record besides the
    result) is checked whole, identity and steps, before unavailability is
    read; only a lone result, a startup failure, can skip, and a session that
    ran and then failed is an error. A timeout is reported before any error
    text is matched. Only an explicit `ERROR` result with an error text can
    report unavailability.
  - Every tool step must name its tool, and a successful result must carry a
    text response and no `finished_reason` field at all.
  - A receipt verifies a Gemini identity only when the requested ID is a
    versioned `gemini-*` ID, through the validator the live gate uses, and
    every observed ID is that ID.
  - The drift caution also covers a commit review over a dirty tree, in both
    CLI gates that use it.

## Review map

| Invariant | Enforcing code or doctrine | Pinning check |
| --- | --- | --- |
| Only a versioned `gemini-*` model is requested | `isGeminiModelId`, shared by the gate and the receipt checker | Gemini gate model suite; Gemini receipt regression |
| A verdict requires every `init` event to name the requested model | Gemini gate identity check | Identity and receipt suites |
| A stream record the gate does not recognise discards the verdict | Gemini gate record parser | Unrecognised-record suite |
| The stream opens with `init` and ends with its one well-formed `result`, checked before any skip | Gemini gate stream structure checks | Stream-structure and identity suites |
| Only a startup failure can skip; a session that ran and failed, or a timeout, is an error | Gemini gate session check and skip rules | Startup-only-skip suite |
| Every tool step names its tool | Gemini gate step check | Delegation suite |
| Content that is not valid UTF-8 never reaches the reviewer | Gemini gate strict decoding | Non-UTF-8 suite |
| A Gemini receipt's every observed ID is the requested one | Receipt checker identity rule | Gemini receipt regression |
| A binary change or unshowable new file never reaches the reviewer | Gemini gate diff and new-file checks | Binary-change and new-file suites |
| Only a missing launcher is a skip | Gemini gate launcher check | Launcher suite |
| Every target is reviewed from the worktree root | Gemini gate review directory | Worktree-root suite |
| A commit review over a dirty tree carries the drift caution | `workingTreeMayDrift` | Diff-context unit suite |
| Delegated or unobserved step types discard the verdict | Gemini gate step allowlist | Delegation suite |
| Incomplete, timed-out or verdict-less turns are errors | Gemini gate classification order | Incomplete-turn and EPIPE suites |
| Unavailability skips; operator error does not | Gemini gate skip rules | Availability and model suites |
| The prompt never travels on argv | Stream-json stdin transport | Exact-argv suite |
| A Gemini receipt completes only on exit 0 with verified identity | Receipt checker | Gemini receipt regression |
| Gemini never enters built-in defaults or fallback | External review doctrine | Profile and routing suites |
| The Claude prompt is unchanged by the shared notes | `lib/gate/diff-context.mjs` | Byte comparison of `--print-prompt` before and after, with the drift caution present |

Helper checks are level 2 when invoked. Role selection and plan-mode
read-only behaviour remain level 3 doctrine and CLI behaviour.

## Verification boundaries

Deterministic tests use a stub `agy` behind a platform shim, including the
Windows `.cmd` shape. Live Antigravity behaviour, the model's availability to a
given account and rate-limit reporting are not exercised locally; the parallel
design records its live probes and their unverified assumptions.
