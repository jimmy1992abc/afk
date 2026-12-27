# Reviewer defaults: GPT-6.2 Sol and MiMo V2.6 Pro

Issue #75.

## Contract

- The Codex review defaults to `gpt-6.2-sol` at `high` effort. `astra` and
  `gpt-6.3-astra` stay the explicit choice, for a pass whose clean result stands
  as the operator's signature.
- The MiMo review and relay default to `mimo-v2.6-pro`.
- A model the caller pins, by `CODEX_REVIEW_MODEL`, `--model` or a raw Codex
  config override, wins over the default in diff and design mode.

## Why

A gate pass is mostly cached input, and per token Astra costs four times as much
as Sol, in dollars and in Codex credits. The default is the best-value model;
Astra is for a pass that stands as a signature. The rates and their date are in
[models and pricing](../../models-and-pricing.md).

MiMo V2.6 Pro has the rates V2.5 Pro had and is in every Token Plan tier. On
2026-12-26 the vendor's price pages listed V2.6 Pro and no longer V2.5 Pro.

## Validation

The pin test of the default table covers both. Selection tests pin each way of
choosing Astra over the default. No live review was run on either new default
for this change.
