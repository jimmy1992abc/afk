# Codex review default: GPT-6.3 Astra

## Contract

AFK Codex review defaults to `gpt-6.3-astra` at `high` effort. The `astra`
alias selects it, and `sol` selects `gpt-6.1-sol`. The `terra` and `luna`
aliases are removed; their full IDs remain valid as explicit pinned values.
Claude review keeps `claude-opus-5-5`, and the `fable`, `sonnet` and `haiku`
aliases move to `claude-fable-5-2`, `claude-sonnet-5-5` and `claude-haiku-5-5`.

The Codex gate runs on the CLI's own sign-in, so the default does not depend on
API token allowances. Explicit flags, environment values, raw Codex config
precedence and opt-in inheritance keep their behavior. GPT-6.3 Astra accepts
`low` to `max` effort; the existing guard already refuses `minimal` for every
GPT-6 model.

## Validation and release

Update the default-dependent tests: shared selection, the emitted diff and
design CLI arguments, review receipts and the Claude `fable` alias. Keep the
override tests on a model distinct from the default so precedence stays
observable, and refuse the removed aliases. A Codex CLI too old for the new ID
rejects it; `CODEX_REVIEW_MODEL=inherit` stays the escape hatch.

Prepare version 1.4.1 from the canonical marketplace and regenerate the host
mirrors. No consuming configuration or state migration is required.
