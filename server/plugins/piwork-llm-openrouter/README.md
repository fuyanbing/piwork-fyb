# piwork-llm-openrouter

piwork model provider plugin (TypeScript), migrated from the Dify marketplace
plugin `langgenius/openrouter 0.3.0` (source extracted at
`llm/langgenius-openrouter_0.3.0`).

## Migration map

| Dify content | piwork counterpart |
| --- | --- |
| `manifest.yaml` | `piwork.plugin.json` |
| `provider/openrouter.yaml` | `definition` in `src/provider.ts` |
| `provider/openrouter.py` | `validateCredentials` in `src/provider.ts` |
| `models/llm/*.yaml` | `modelCatalog` in `src/models.ts` |
| `models/llm/llm.py` | Pi's official `openai-completions` API implementation (not reimplemented) |
| `models/rerank|text_embedding|tts|speech2text` | Not migrated (first-phase piwork plugin contract is llm-only) |
| `_assets/icon.svg` | `assets/icon.svg` (served to the chat model dropdown via `/api/models/icon`) and `public/images/model-providers/openrouter.svg` (admin models page logo) |
| `_assets/icon-dark.svg`, `_assets/openrouter.png` | Kept in `assets/` (dark variant declared as `iconDark`; PNG is the original brand art) |

## Behavior notes

- Protocol: the OpenAI-compatible wire protocol is covered by Pi's official
  `openai-completions` implementation. `compat.thinkingFormat: "openrouter"`
  sends `reasoning: { effort }` (matching the source catalog's
  `reasoning_effort` rule) and pi-ai parses streamed `reasoning_content` into
  native thinking events. This mirrors pi-ai's own generated OpenRouter
  catalog; `supportsDeveloperRole: false`, `supportsStrictMode: true`,
  `sendSessionAffinityHeaders: true` are declared explicitly, everything else
  follows pi-ai's URL detection for the fixed `https://openrouter.ai/api/v1`
  base URL (`max_completion_tokens` field included).
- Reasoning flag: `features.reasoning` is set from the source YAML
  `reasoning_effort` parameter rule (45 of 131 models). Models gated by other
  rule names (`thinking` on 1 model, `reasoning_budget`) are not flagged.
- Credentials: `api_key` (secret) only, matching the piwork-llm-deepseek
  reference. The base URL is fixed to Dify's default
  (`https://openrouter.ai/api/v1` from `models/_endpoint_utils.py`) and the
  probe model is fixed to `openrouter/auto` (from `provider/openrouter.py`);
  neither is exposed as a credential field. Dify's optional `endpoint_url`
  override is not migrated.
- Catalog: 131 chat models ordered by `_position.yaml` (95 entries; 36
  additional YAML-only models appended at the end, deduped by the `model`
  field). Model ids keep their vendor prefix (e.g. `openai/gpt-4o`). No
  upstream model is marked deprecated.
- Pricing: converted from the Dify `pricing.unit` convention to
  per-million-token USD values (`input × unit × 1e6`; verified against
  gpt-4o 5.00 → 5 USD/M and deepseek-chat 0.18 → 0.18 USD/M).
  `anthropic/claude-haiku-4.5` ships a suspicious upstream unit (computed
  1000/5000 per million) — verify against the OpenRouter price list before
  relying on it.
- `defaultMaxTokens` falls back to 4096 for 30+ models without a
  `max_tokens` rule; the platform does not send max_tokens by default, so
  this only bounds client-side display.
- Not migrated: image/audio generation model types, OpenRouter app endpoints,
  and provider-preference routing parameters beyond the catalog.

## Packaging

```bash
pnpm tsx scripts/package-plugin.mts plugins/piwork-llm-openrouter
# → dist/piwork-llm-openrouter.zip
```
