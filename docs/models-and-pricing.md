# Models, prices, and aliases

Checked on 2026-09-10. Prices below are reference rates, not a billing engine.
AFK reports provider usage where available; it does not calculate an invoice.

## Current selections

Plugin defaults below reflect 1.5.4. Provider and pricing notes retain the
2026-09-10 source check, except the Claude lineup and rates, refreshed on
2026-12-01, the Opus 5.6 and Sonnet 5.6 entries, added on 2026-12-25, the
GPT-6.3 Astra, GPT-6.2 Sol and MiMo entries, checked on 2026-12-26, and the
Gemini row, checked on 2026-11-15.

| Role | Selection | Release decision |
| --- | --- | --- |
| Codex review | `gpt-6.2-sol`, high effort | Fixed default, chosen on price; `astra` (`gpt-6.3-astra`) is the choice for a pass that stands as a signature |
| Claude review | `claude-opus-5-6`, high effort | Fixed default; `fable`, `sonnet` and `haiku` select Fable 5.2, Sonnet 5.6 and Haiku 5.5 |
| GLM review | `glm-5.3` | Updated from GLM-5.1 |
| DeepSeek review/relay | `deepseek-flash` | Default; explicit `deepseek-v4-pro` remains supported |
| MiMo review/relay | `mimo-v2.6-pro` | Updated from V2.5 Pro at the same rates |
| Gemini review | `gemini-4-argon-high` through the signed-in Antigravity CLI | Opt-in role; only a versioned `gemini-*` ID is accepted |
| Kimi review | Installed CLI selection | Preserve account/CLI selection; no invented API model default |
| Kimi/OpenAI API relay | Explicit model configuration | Preserve the endpoint-specific choice |

GPT-6.2 Sol is the Codex default; Astra 6.3 is an explicit option. The Codex
gate runs on the CLI's own sign-in, so a pass draws on the account's Codex
allowance, not on API tokens. In Codex credits per million tokens, Sol 6.2 costs
50 input, 2.5 cached input and 250 output, and Astra 6.3 costs 200, 10 and
1,000: four times as much, as in the API rates below. No claim is made about
review quality on either model without task-level evaluations.
[Codex pricing](https://learn.chatgpt.com/docs/pricing),
[OpenAI model guidance](https://developers.openai.com/api/docs/guides/latest-model),
[Codex models](https://learn.chatgpt.com/docs/models).

Claude's current lineup is Fable 5.2 (`claude-fable-5-2`), Opus 5.6
(`claude-opus-5-6`), Sonnet 5.6 (`claude-sonnet-5-6`), and Haiku 5.5
(`claude-haiku-5-5`). Full model IDs remain usable when an account or gateway
does not support the new AFK shortcut target. A master session places Fable,
Opus and Sonnet on its session tiers as its
[model labels](../skills/afk-master/references/planning.md#model-labels)
state; Haiku is not a session tier.
[Claude models](https://platform.claude.com/docs/en/models/overview),
[Claude Code configuration](https://code.claude.com/docs/en/model-config).

Gemini 4 Argon is available in Antigravity for eligible paid accounts. The
Antigravity CLI carries the effort in the model ID, so the gate records no
separate effort, and usage is charged to the signed-in account rather than a
per-token API key. Run `agy models` to list the IDs an account offers.
[Antigravity CLI headless mode](https://antigravity.google/docs/cli/headless),
[Antigravity CLI modes](https://antigravity.google/docs/cli/modes).

## API reference rates

USD per million tokens, except the separately labeled CNY table. OpenAI rows
use Standard short-context rates. Cache writes, long context, Fast/Batch/Flex
processing, regional processing, tools, and taxes may change the total.

| Model | Uncached input | Cached input | Cache write | Output |
| --- | ---: | ---: | ---: | ---: |
| GPT-6.3 Astra | $8.00 | $0.40 | $10.00 | $40.00 |
| GPT-6.2 Sol | $2.00 | $0.10 | $2.50 | $10.00 |
| GPT-6 Astra | $10.00 | $1.00 | $12.50 | $50.00 |
| GPT-5.6 Sol | $4.00 | $0.40 | $5.00 | $20.00 |
| GPT-5.6 Terra | $2.00 | $0.20 | $2.50 | $12.00 |
| GPT-5.6 Luna | $0.20 | $0.02 | $0.25 | $1.20 |

The cache-write column is OpenAI's Standard rate. For the four GPT-6 Astra and
GPT-5.6 rows, long-context input/cache-read/cache-write rates are twice the
short-context rates; their long-context output rates are $75, $30, $18,
and $1.80 respectively. These are API rates, not a conversion from Codex
subscription percentages. [OpenAI pricing](https://developers.openai.com/api/docs/pricing).

| Model | Uncached input | Cached input | Output |
| --- | ---: | ---: | ---: |
| Claude Fable 5.2 | $8.00 | See provider cache pricing | $40.00 |
| Claude Opus 5.6 | $4.00 | See provider cache pricing | $20.00 |
| Claude Sonnet 5.6 | $2.00 | See provider cache pricing | $10.00 |
| Claude Haiku 5.5 | $0.10 | See provider cache pricing | $0.50 |

Haiku 5.5 rates apply to prompts up to 100K tokens; longer prompts are $0.50
input and $2.50 output.
[Claude model rates](https://platform.claude.com/docs/en/models/overview).

| Model | Uncached input | Cached input | Output |
| --- | ---: | ---: | ---: |
| GLM-5.3 | $1.40 | $0.26 | $4.40 |
| GLM-5.3-Flash | $0.15 | $0.03 | $0.50 |

GLM-5.3-Flash is a documented lower-cost alternative, not this release's
review default. The GLM gate defaults to the Coding Plan endpoint; a Coding
Plan quota is separate from these ordinary API reference rates.
[Z.ai pricing](https://docs.z.ai/guides/overview/pricing).

| DeepSeek model / period | Uncached input | Cached input | Output |
| --- | ---: | ---: | ---: |
| V4 Pro / peak | $1.32 | $0.044 | $3.96 |
| V4 Pro / off-peak | $0.66 | $0.022 | $1.98 |
| V4 Flash / peak | $0.44 | $0.014 | $1.32 |
| V4 Flash / off-peak | $0.22 | $0.007 | $0.66 |

Peak periods are Monday through Friday, 01:00–04:00 and 06:00–10:00 UTC;
all other times use off-peak rates. Earlier promotional prices are obsolete.
[DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/).

| MiMo model | Uncached input | Cached input | Output |
| --- | ---: | ---: | ---: |
| MiMo-V2.6-Pro / overseas USD | $0.435 | $0.0036 | $0.87 |
| MiMo-V2.6-Pro / domestic CNY | ¥3.00 | ¥0.025 | ¥6.00 |

The gate and relay default to MiMo's domestic Token Plan endpoint. Every Token
Plan tier includes V2.6 Pro. Token Plan uses a separate subscription key/quota;
ordinary API balance and Token Plan credits are not interchangeable. Monthly
Lite/Standard/Pro/Max list prices are $6/$16/$50/$100 or ¥39/¥99/¥329/¥659. Pro-model tokens consume
300 credits per uncached input token, 2.5 per cached input token, and 600 per
output token. [MiMo API pricing](https://mimo.mi.com/docs/zh-CN/price/pay-as-you-go),
[MiMo Token Plan](https://mimo.mi.com/docs/en-US/tokenplan/Token%20Plan/subscription).

Kimi now lists `kimi-k3`, `kimi-k2.7-code`, its high-speed variant, and
`kimi-k2.6`. Its pricing overview delegates token rates to individual model
pages; a complete K3 rate table was not retrievable during this check, so no
unverified numerical rate is reproduced here. CLI membership remains distinct
from API billing. [Kimi models](https://platform.kimi.com/docs/models),
[Kimi API pricing](https://platform.kimi.com/docs/pricing/chat).

## Which aliases reduce maintenance?

| Provider/surface | Verified behavior | AFK decision |
| --- | --- | --- |
| DeepSeek API | `deepseek-v4-pro` and `deepseek-v4-flash` already follow updates within their V4 lines | Keep the documented identifiers; no `-latest` suffix |
| Claude API | IDs from generation 4.6 onward, even dateless ones, identify fixed snapshots | Keep explicit IDs for review identity checks |
| Claude Code | `opus`, `sonnet`, `fable`, and `best` can move and depend on provider/account configuration | Document as host options; AFK shortcuts expand to explicit IDs instead |
| Codex | No general-purpose evergreen coding alias was established in the checked docs; model inheritance remains available | Keep the fixed review default; `CODEX_REVIEW_MODEL=inherit` is an explicit opt-in |
| OpenAI API | `chat-latest` is a ChatGPT model alias; Daybreak aliases require separately approved access | Neither is a substitute for AFK's general coding reviewer |
| Kimi API | `kimi-latest` retired on 2026-01-28 | Do not use it; select a currently available API model |
| Kimi CLI | The host selects its configured model; current Kimi Code releases refresh API-key model lists | Keep CLI selection; availability is not proof of which model answered |
| GLM / MiMo API | No general evergreen alias was established in the checked model documentation | Keep versioned IDs and environment overrides |

DeepSeek explicitly documents the moving V4 mapping in its
[API introduction](https://api-docs.deepseek.com/). Claude distinguishes fixed
API snapshots from [CLI aliases](https://code.claude.com/docs/en/model-config)
in its [versioning guide](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions).
Kimi lists its retired aliases in the [model catalog](https://platform.kimi.com/docs/models);
CLI updates are documented in the [Kimi Code changelog](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html).
OpenAI documents [API prices and specialized aliases](https://developers.openai.com/api/docs/pricing)
and [Daybreak access](https://developers.openai.com/api/docs/guides/safety-checks/cybersecurity).

Moving aliases reduce identifier maintenance but can change price, capability,
and results without a plugin release. Receipts retain requested selection and
observed identity separately; a moving identifier is not an immutable-model
guarantee. No new background model lookup or paid validation call is added.
