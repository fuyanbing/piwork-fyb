import "server-only";

import type {
  ModelProviderPluginRecord,
  SearchAdapterType,
  SearchChannelRecord,
} from "@/lib/db/schema";
import type {
  NewSearchCallRecord,
  SearchPolicySnapshot,
} from "@/lib/db/search-settings-queries";
import type { SearchAdapter, SearchAdapterResult } from "./adapters/types";
import type { SearchCredential } from "./credentials";
import { isSearchError, isSearchInputError, SearchError } from "./errors";
import { reserveSearchAdmission, reserveSearchRunBudget } from "./limits";
import {
  evaluateSearchChannel,
  hasCompleteStaticConfig,
  type SearchChannelState,
  type SearchLane,
} from "./policy";
import { type SearchResponse, searchInputSchema } from "./protocol";
import {
  type SearchRegistry,
  type ServiceLoader,
  searchServices,
} from "./registry";

/**
 * Unified search gateway (design doc §5.3). Every business search of every
 * session shape goes through it; the selected service and its credentials
 * are decided here from the committed database policy, never by the caller.
 */

/** Maximum wall time for one search. */
export const SEARCH_TOTAL_TIMEOUT_MS = 40_000;

const MAX_TOOL_CALL_ID_LENGTH = 128;

export type SearchGatewayDeps = ServiceLoader & {
  /** The adapter of a channel bound to its credential, or null when the implementation is unavailable. */
  adapterFor: (
    channel: SearchChannelRecord,
    credential: SearchCredential,
    services?: SearchRegistry
  ) => SearchAdapter | null;
  /** Plugin access check; only called for the plugin-backed channel. */
  accessReady: (
    channel: SearchChannelRecord,
    services?: SearchRegistry
  ) => Promise<boolean>;
  loadPluginRefs: (ids: string[]) => Promise<ModelProviderPluginRecord[]>;
  /** Database errors propagate; the gateway reports `settings_unavailable`. */
  loadPolicy: () => Promise<SearchPolicySnapshot>;
  now: () => number;
  /** Best-effort metadata write; failures are logged, never surfaced. */
  record: (records: NewSearchCallRecord[]) => Promise<void>;
  resolveCredential: (
    channel: SearchChannelRecord,
    plugin?: ModelProviderPluginRecord
  ) => SearchCredential | null;
};

export type ParsedSearchInput = ReturnType<typeof parseSearchInput>;

/** One logical search. The input is untrusted until the gateway has parsed it. */
export type SearchExecutor = (
  input: unknown,
  signal?: AbortSignal,
  context?: { toolCallId?: string }
) => Promise<SearchResponse>;

export type ResolvedSearchChannel = SearchChannelState & {
  channel: SearchChannelRecord;
  /** Present only when the local credential check passed. */
  credential: SearchCredential | null;
};

// Failure factories live outside the catch clauses that use them: the caught
// errors can carry database, transport or credential details that must not be
// retained as a cause.
function settingsUnavailable(): SearchError {
  return new SearchError("settings_unavailable");
}

function unauthorized(): SearchError {
  return new SearchError("search_unauthorized");
}

function attemptFailure(error: unknown, attemptAborted: boolean): SearchError {
  if (isSearchError(error)) {
    return error;
  }
  return attemptAborted
    ? new SearchError("search_timeout")
    : new SearchError("provider_unavailable");
}

async function loadPolicy(
  deps: Pick<SearchGatewayDeps, "loadPolicy">
): Promise<SearchPolicySnapshot> {
  try {
    return await deps.loadPolicy();
  } catch {
    // The database is the only policy source: a failed read never falls back
    // to environment variables or a default provider.
    // biome-ignore lint/style/useErrorCause: database causes can name internal resources and are dropped on purpose
    throw settingsUnavailable();
  }
}

/**
 * Local "currently valid" check of every channel row, in policy order. Each
 * step only runs when the previous one passed, so credentials are not
 * decrypted for a channel that is already known to be unusable.
 */
export async function resolveSearchChannels(
  deps: Pick<
    SearchGatewayDeps,
    "accessReady" | "loadPluginRefs" | "resolveCredential"
  >,
  channels: SearchChannelRecord[],
  services?: SearchRegistry
): Promise<Map<string, ResolvedSearchChannel>> {
  const resolved = await Promise.all(
    channels.map(async (channel) => {
      const usableSoFar =
        channel.enabled && hasCompleteStaticConfig(channel, services);
      const accessReady =
        usableSoFar &&
        (await deps.accessReady(channel, services).catch(() => false));
      const credential =
        usableSoFar && accessReady ? deps.resolveCredential(channel) : null;
      return [
        channel.id,
        {
          channel,
          credential,
          ...evaluateSearchChannel(
            channel,
            {
              accessReady,
              credentialAvailable: credential !== null,
            },
            services
          ),
        },
      ] as const;
    })
  );
  return new Map(resolved);
}

export function parseSearchInput(input: unknown) {
  const parsed = searchInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new SearchError("search_invalid_input");
  }
  return parsed.data;
}

/**
 * Capability constraints are enforced before any external request
 * (design doc §5.2). They are input errors: the model must change the query,
 * so they never reach a provider.
 */
export function checkAdapterInput(
  adapter: SearchAdapter,
  args: ParsedSearchInput
): void {
  if ([...args.query].length > adapter.capabilities.maxQueryLength) {
    throw new SearchError("search_query_too_long", {
      limit: adapter.capabilities.maxQueryLength,
    });
  }
  // The plugin would expand an array-shaped query into unlimited parallel
  // queries, so the whole shape is rejected rather than parsed.
  if (
    adapter.capabilities.expandsBracketedQuery &&
    args.query.startsWith("[") &&
    args.query.endsWith("]")
  ) {
    throw new SearchError("search_invalid_input");
  }
}

/**
 * One adapter call under the attempt's own time budget. Every failure comes
 * back as a classified `SearchError`; adapter-specific errors never leave.
 */
export async function runSearchAdapter(
  adapter: SearchAdapter,
  args: ParsedSearchInput,
  credential: SearchCredential,
  deadline: AbortSignal
): Promise<SearchAdapterResult> {
  checkAdapterInput(adapter, args);
  const signal = AbortSignal.any([
    AbortSignal.timeout(adapter.capabilities.timeoutMs),
    deadline,
  ]);
  try {
    return await adapter.search({
      apiKey: credential.apiKey,
      limit: args.limit,
      query: args.query,
      recency: args.recency,
      signal,
    });
  } catch (error) {
    throw attemptFailure(error, signal.aborted);
  }
}

type CallRecordFields = {
  actualProvider?: string;
  durationMs: number;
  errorCode: string | null;
  externalRequests: number;
  resultCount: number;
  status: "failed" | "passed";
  toolCallId?: string;
};

function callRecord(
  scope: { lane: SearchLane; runId: string },
  channelId: SearchAdapterType | null,
  policyRevision: number,
  fields: CallRecordFields
): NewSearchCallRecord {
  return {
    actualProvider: fields.actualProvider ?? null,
    attempt: 1,
    channelId,
    durationMs: fields.durationMs,
    errorCode: fields.errorCode,
    externalRequests: fields.externalRequests,
    lane: scope.lane,
    policyRevision,
    resultCount: fields.resultCount,
    runId: scope.runId,
    status: fields.status,
    toolCallId: fields.toolCallId?.slice(0, MAX_TOOL_CALL_ID_LENGTH),
  };
}

async function writeRecords(
  deps: Pick<SearchGatewayDeps, "record">,
  records: NewSearchCallRecord[]
): Promise<void> {
  if (records.length === 0) {
    return;
  }
  try {
    await deps.record(records);
  } catch {
    // Call records are metadata only; losing them never affects the search.
    console.warn("[search] failed to write call records");
  }
}

/**
 * Per-run gateway. Identity is bound by the host, never supplied by the
 * model. Each call uses the selected service once.
 */
export function createSearchGateway(options: {
  authorize: () => Promise<void>;
  deps: SearchGatewayDeps;
  lane: SearchLane;
  runId: string;
  userId: string;
}): SearchExecutor {
  const { deps } = options;
  return async (input, signal, context = {}) => {
    signal?.throwIfAborted();
    const args = parseSearchInput(input);
    const { channels: policyChannels, settings } = await loadPolicy(deps);
    if (!settings?.enabled) {
      throw new SearchError("search_disabled");
    }
    signal?.throwIfAborted();
    // Authorization failures never degrade to another identity or channel.
    try {
      await options.authorize();
    } catch {
      // biome-ignore lint/style/useErrorCause: authorization causes can expose database or configuration details and are dropped on purpose
      throw unauthorized();
    }
    signal?.throwIfAborted();

    const selected = policyChannels.find(
      (channel) => channel.id === settings.primaryChannelId
    );
    if (!selected) {
      throw new SearchError("search_unconfigured");
    }
    const services = await searchServices(deps, [selected.id]).catch(() => {
      throw settingsUnavailable();
    });
    const resolved = (
      await resolveSearchChannels(deps, [selected], services)
    ).get(selected.id);
    const credential = resolved?.credential;
    if (!resolved?.valid || !credential) {
      throw new SearchError(resolved?.reason ?? "search_unconfigured");
    }

    reserveSearchRunBudget(options.runId, options.lane);
    const release = reserveSearchAdmission(options.userId);
    const startedAt = deps.now();
    const elapsed = () => Math.max(0, Math.round(deps.now() - startedAt));
    const deadline = AbortSignal.any([
      AbortSignal.timeout(SEARCH_TOTAL_TIMEOUT_MS),
      ...(signal ? [signal] : []),
    ]);
    const records: NewSearchCallRecord[] = [];
    const record = (
      fields: Omit<CallRecordFields, "durationMs" | "toolCallId">
    ) => {
      records.push(
        callRecord(options, selected.id, settings.revision, {
          ...fields,
          durationMs: elapsed(),
          toolCallId: context.toolCallId,
        })
      );
    };
    try {
      const adapter = deps.adapterFor(selected, credential, services);
      if (!adapter) {
        record({
          errorCode: "search_unconfigured",
          externalRequests: 0,
          resultCount: 0,
          status: "failed",
        });
        throw new SearchError("search_unconfigured");
      }
      checkAdapterInput(adapter, args);
      try {
        const result = await runSearchAdapter(
          adapter,
          args,
          credential,
          deadline
        );
        record({
          actualProvider: result.provider,
          errorCode: null,
          externalRequests: result.externalRequests,
          resultCount: result.results.length,
          status: "passed",
        });
        return {
          channel: selected.id,
          hasPublishedDates: adapter.capabilities.hasPublishedDates,
          provider: result.provider,
          recency: result.recency,
          results: result.results,
        };
      } catch (error) {
        signal?.throwIfAborted();
        const failure = attemptFailure(error, deadline.aborted);
        record({
          errorCode: failure.code,
          // A rejected input and a blocked endpoint never reach the provider.
          externalRequests:
            isSearchInputError(failure.code) ||
            failure.code === "search_endpoint_blocked"
              ? 0
              : adapter.capabilities.maxExternalRequests,
          resultCount: 0,
          status: "failed",
        });
        throw failure;
      }
    } finally {
      release();
      await writeRecords(deps, records);
    }
  };
}
