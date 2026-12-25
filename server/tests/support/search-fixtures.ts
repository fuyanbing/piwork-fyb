// biome-ignore-all lint/suspicious/useAwait: In-memory test doubles implement the gateway's async contracts without awaiting.
import type {
  SearchAdapterType,
  SearchChannelRecord,
} from "../../lib/db/schema";
import type { NewSearchCallRecord } from "../../lib/db/search-settings-queries";
import type {
  SearchAdapter,
  SearchAdapterCapabilities,
  SearchAdapterRequest,
  SearchAdapterResult,
} from "../../lib/search/adapters/types";
import { SearchError } from "../../lib/search/errors";
import type { SearchGatewayDeps } from "../../lib/search/gateway";

/**
 * In-memory fixtures of the search policy and a harness that stands in for
 * the database, the adapters and the call-record store. Nothing here touches
 * the network.
 */

export function searchChannel(
  overrides: Partial<SearchChannelRecord> = {}
): SearchChannelRecord {
  return {
    credentialSource: "dedicated",
    credentialVersion: 0,
    enabled: true,
    encryptedCredentials: null,
    id: "deepseek",
    publicConfig: {},
    revision: 0,
    testDurationMs: null,
    testErrorCode: null,
    testedAt: null,
    testedCredentialVersion: null,
    testedRevision: null,
    testStatus: null,
    ...overrides,
  };
}

export type SearchSettingsFixture = {
  enabled: boolean;
  primaryChannelId: SearchAdapterType | null;
  revision: number;
};

export function searchSettings(
  overrides: Partial<SearchSettingsFixture> = {}
): SearchSettingsFixture {
  return {
    enabled: true,
    primaryChannelId: "deepseek",
    revision: 3,
    ...overrides,
  };
}

export const DIRECT_CAPABILITIES: SearchAdapterCapabilities = {
  expandsBracketedQuery: false,
  hasPublishedDates: true,
  internalRetry: "none",
  maxExternalRequests: 1,
  maxQueryLength: 500,
  recency: "strict",
  timeoutMs: 12_000,
};

export const EMPTY_RESULT: SearchAdapterResult = {
  externalRequests: 1,
  provider: "test",
  recency: "none",
  results: [],
};

export type FakeAdapter = SearchAdapter & {
  calls: SearchAdapterRequest[];
};

export type AdapterScript =
  | SearchAdapterResult
  | SearchError
  | ((request: SearchAdapterRequest) => Promise<SearchAdapterResult>);

/** An adapter whose behavior is scripted per test; every request is recorded. */
export function fakeAdapter(
  script: AdapterScript = EMPTY_RESULT,
  capabilities: Partial<SearchAdapterCapabilities> = {}
): FakeAdapter {
  const adapter: FakeAdapter = {
    calls: [],
    capabilities: { ...DIRECT_CAPABILITIES, ...capabilities },
    async search(request) {
      adapter.calls.push(request);
      if (script instanceof SearchError) {
        throw script;
      }
      if (typeof script === "function") {
        return script(request);
      }
      return structuredClone(script);
    },
  };
  return adapter;
}

export type SearchHarness = {
  accessReady: Set<string>;
  adapters: Map<string, FakeAdapter>;
  clock: number;
  /** Channel ids that resolve to a usable credential. */
  credentials: Set<string>;
  deps: SearchGatewayDeps;
  policy: {
    channels: SearchChannelRecord[];
    settings: SearchSettingsFixture | null;
  };
  policyReads: number;
  records: NewSearchCallRecord[];
  recordFailures: boolean;
};

export function createSearchHarness(
  options: {
    adapters?: Record<string, FakeAdapter>;
    policy?: SearchHarness["policy"];
  } = {}
): SearchHarness {
  const adapters = new Map(Object.entries(options.adapters ?? {}));
  const policy = options.policy ?? {
    channels: [searchChannel()],
    settings: searchSettings(),
  };
  const harness: SearchHarness = {
    accessReady: new Set(["deepseek", "tavily", "brave", "exa"]),
    adapters,
    clock: 1_000_000,
    credentials: new Set(policy.channels.map((channel) => channel.id)),
    deps: {
      accessReady: async (channel) => harness.accessReady.has(channel.id),
      adapterFor: (channel) => adapters.get(channel.id) ?? null,
      loadPolicy: async () => {
        harness.policyReads += 1;
        return structuredClone(harness.policy);
      },
      loadServices: async () =>
        Object.fromEntries(
          ["deepseek", "tavily", "brave", "exa"].map((id) => [
            id,
            {
              adapter: adapters.get(id) ?? fakeAdapter(EMPTY_RESULT),
              name: id,
              registrationUrl: "https://pi.dev/",
            },
          ])
        ),
      now: () => harness.clock,
      record: async (rows) => {
        if (harness.recordFailures) {
          throw new Error("database down");
        }
        harness.records.push(...rows);
      },
      resolveCredential: (channel) =>
        harness.credentials.has(channel.id)
          ? { apiKey: `key-${channel.id}`, version: 1 }
          : null,
    },
    policy,
    policyReads: 0,
    recordFailures: false,
    records: [],
  };
  return harness;
}

/** Fakes that mirror the capability declarations of the real adapters. */
export function defaultAdapters(): Record<string, FakeAdapter> {
  return {
    brave: fakeAdapter(
      { ...EMPTY_RESULT, provider: "tavily" },
      {
        expandsBracketedQuery: true,
        hasPublishedDates: false,
        maxQueryLength: 500,
        recency: "strict",
        timeoutMs: 30_000,
      }
    ),
    deepseek: fakeAdapter(
      { ...EMPTY_RESULT, provider: "deepseek" },
      { maxQueryLength: 128, recency: "approximate" }
    ),
    tavily: fakeAdapter({ ...EMPTY_RESULT, provider: "tavily" }),
  };
}
