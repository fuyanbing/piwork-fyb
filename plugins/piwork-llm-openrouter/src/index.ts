import { createProvider, type Model } from "@earendil-works/pi-ai";
import { openAICompletionsApi } from "@earendil-works/pi-ai/api/openai-completions.lazy";
import type { PiworkLlmExtensionAPI } from "@piwork/model-provider-sdk";

import { modelCatalog } from "./models";
import { DEFAULT_BASE_URL, definition } from "./provider";

export { definition, validateCredentials } from "./provider";

/** Catalog entry -> Pi Model (openai-completions protocol + OpenRouter params) */
function toPiModel(
  entry: (typeof modelCatalog)[number],
  providerId: string,
  baseUrl: string
): Model<"openai-completions"> {
  return {
    api: "openai-completions",
    baseUrl,
    compat: {
      sendSessionAffinityHeaders: true,
      // OpenRouter routes reasoning through a nested reasoning:{effort} object
      // and rejects the developer role. This mirrors pi-ai's own generated
      // OpenRouter catalog (dist/providers/data/openrouter.json); everything
      // else (max_completion_tokens, store, affinity headers) matches pi-ai's
      // URL detection for openrouter.ai, which also applies here because the
      // base URL is fixed.
      supportsDeveloperRole: false,
      supportsStrictMode: true,
      thinkingFormat: "openrouter",
    },
    contextWindow: entry.properties.contextSize,
    cost: {
      cacheRead: 0,
      cacheWrite: 0,
      input: entry.pricing?.input ?? 0,
      output: entry.pricing?.output ?? 0,
    },
    id: entry.modelId,
    input: entry.features.vision ? ["text", "image"] : ["text"],
    maxTokens: entry.properties.defaultMaxTokens,
    name: entry.label["zh-CN"] ?? entry.label.en ?? entry.modelId,
    provider: providerId,
    reasoning: entry.features.reasoning,
  };
}

/**
 * Plugin entry: the activate factory registers a full Pi Provider. The wire
 * protocol is pi-ai's official openai-completions implementation (OpenRouter
 * reasoning:{effort} mapping and reasoning_content parsing included); no
 * custom ProviderStreams are implemented.
 */
export default function activate(pi: PiworkLlmExtensionAPI) {
  const { credentials, runtimeProviderId } = pi.context;

  const apiKey =
    typeof credentials.api_key === "string" ? credentials.api_key.trim() : "";
  if (!apiKey) {
    throw new Error("OpenRouter plugin requires the api_key credential");
  }

  const provider = createProvider({
    api: openAICompletionsApi(),
    auth: {
      // Credentials are injected by the host at activation time; wrapped as a
      // static ApiKey auth here.
      apiKey: {
        name: "OpenRouter API key",
        resolve: async () => ({
          auth: { apiKey },
          source: "piwork-llm-openrouter",
        }),
      },
    },
    baseUrl: DEFAULT_BASE_URL,
    id: runtimeProviderId,
    models: modelCatalog.map((entry) =>
      toPiModel(entry, runtimeProviderId, DEFAULT_BASE_URL)
    ),
    name: definition.name["zh-CN"] ?? definition.name.en ?? runtimeProviderId,
  });

  pi.registerProvider(provider);
}
