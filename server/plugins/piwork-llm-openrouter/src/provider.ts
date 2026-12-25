import type {
  ProviderDefinition,
  ValidateCredentialsContext,
} from "@piwork/model-provider-sdk";

import { modelCatalog } from "./models";

/** OpenRouter OpenAI-compatible endpoint (Dify models/_endpoint_utils.py DEFAULT_ENDPOINT_URL) */
export const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

/** Dify openrouter.py probes connectivity with the auto-routing model */
const VALIDATION_MODEL = "openrouter/auto";

export const definition: ProviderDefinition = {
  credentialFields: [
    {
      label: { en: "API Key", "zh-CN": "API Key" },
      placeholder: {
        en: "Enter your API Key",
        "zh-CN": "在此输入您的 API Key",
      },
      required: true,
      type: "secret-input",
      variable: "api_key",
    },
  ],
  description: {
    en: "OpenRouter aggregator: commercial and open-source chat models behind one API, with thinking mode, tool calling, and vision.",
    "zh-CN":
      "OpenRouter 聚合平台：统一接入商用与开源对话模型，支持思考模式、工具调用与视觉理解。",
  },
  help: {
    title: {
      en: "Get your API key from OpenRouter",
      "zh-CN": "从 OpenRouter 获取 API Key",
    },
    url: {
      en: "https://openrouter.ai/keys",
      "zh-CN": "https://openrouter.ai/keys",
    },
  },
  models: modelCatalog,
  name: { en: "OpenRouter", "zh-CN": "OpenRouter" },
  networkHosts: ["openrouter.ai"],
  provider: "openrouter",
};

/**
 * Credential validation: one minimal non-streaming completion with
 * max_tokens=1, mirroring the Dify probe. The auto-routing model is used so
 * any valid OpenRouter key passes regardless of model-specific credits.
 */
export async function validateCredentials(
  ctx: ValidateCredentialsContext
): Promise<void> {
  const apiKey =
    typeof ctx.credentials.api_key === "string"
      ? ctx.credentials.api_key.trim()
      : "";
  if (!apiKey) {
    throw new Error("api_key is required");
  }

  const response = await ctx.fetch(`${DEFAULT_BASE_URL}/chat/completions`, {
    body: JSON.stringify({
      max_tokens: 1,
      messages: [{ content: "ping", role: "user" }],
      model: VALIDATION_MODEL,
      stream: false,
    }),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    method: "POST",
    signal: ctx.signal,
  });

  if (response.ok) {
    return;
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error(`Invalid API key (HTTP ${response.status})`);
  }
  throw new Error(
    `Credential validation failed: HTTP ${response.status} ${response.statusText}`
  );
}
