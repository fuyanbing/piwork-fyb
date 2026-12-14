import "server-only";

import type {
  ModelProviderPluginRecord,
  SearchAdapterType,
  SearchChannelRecord,
} from "@/lib/db/schema";
import {
  loadSearchSettingsStamp,
  recordSearchChannelTest,
  type SearchChannelSave,
  type SearchCredentialRefOption,
  type SearchPolicySave,
  SearchSettingsConflictError,
  saveSearchPolicy,
} from "@/lib/db/search-settings-queries";
import {
  type SearchCredential,
  type SearchCredentialStatus,
  searchCredentialStatus,
} from "@/lib/search/credentials";
import {
  isSearchError,
  SEARCH_ERROR_CODES,
  type SearchErrorCode,
} from "@/lib/search/errors";
import {
  type ParsedSearchInput,
  runSearchAdapter,
  SEARCH_TOTAL_TIMEOUT_MS,
  type SearchGatewayDeps,
} from "@/lib/search/gateway";
import {
  defaultSearchChannel,
  evaluateSearchCapability,
  evaluateSearchChannel,
  hasCompleteStaticConfig,
  type SearchChannelState,
  type SearchPolicyIssue,
  validateSearchPolicyDraft,
} from "@/lib/search/policy";
import {
  isSearchService,
  type SearchRegistry,
  searchServices,
} from "@/lib/search/registry";
import { productionSearchDeps } from "@/lib/search/runtime";
import type { SearchSettingsPatch } from "./search-settings-schema";
import type {
  SearchChannelTestResult,
  SearchChannelView,
  SearchSettingsView,
} from "./search-settings-view";

export type {
  SearchChannelTestResult,
  SearchChannelView,
  SearchSettingsView,
} from "./search-settings-view";

/**
 * Admin domain of the managed web search (design doc §4, §7.2): the status
 * view, the atomic save and the connection diagnostic. Nothing here returns a
 * credential, a provider response or an internal address; failures are
 * reported as one of the classified error codes.
 */

/** True for the revision conflict raised by the admin domain or the save query. */
export function isSearchSettingsConflict(error: unknown): boolean {
  return error instanceof SearchSettingsConflictError;
}

/** The diagnostic is one fixed public query with the smallest result page. */
const DIAGNOSTIC_INPUT: ParsedSearchInput = {
  limit: 1,
  query: "technology news",
};

/** One diagnostic per administrator and channel at a time, three a minute. */
export const SEARCH_DIAGNOSTICS_PER_MINUTE = 3;
const DIAGNOSTIC_WINDOW_MS = 60_000;

/** The draft breaks a policy rule; `issues` say which ones. */
export class SearchSettingsValidationError extends Error {
  readonly issues: SearchPolicyIssue[];

  constructor(issues: SearchPolicyIssue[]) {
    super("search-settings:invalid-policy");
    this.name = "SearchSettingsValidationError";
    this.issues = issues;
  }
}

/** More diagnostics than allowed for this administrator and channel. */
export class SearchSettingsRateLimitedError extends Error {
  constructor() {
    super("search-settings:rate-limited");
    this.name = "SearchSettingsRateLimitedError";
  }
}

/** The channel was never saved, so there is nothing to diagnose. */
export class SearchChannelNotFoundError extends Error {
  constructor() {
    super("search-settings:channel-not-found");
    this.name = "SearchChannelNotFoundError";
  }
}

export type SearchSettingsAdminDeps = SearchGatewayDeps & {
  /** Credential dimension of the status view; never includes the key. */
  credentialStatus: (
    channel: SearchChannelRecord,
    plugin?: ModelProviderPluginRecord
  ) => SearchCredentialStatus;
  loadCredentialRefOptions: () => Promise<SearchCredentialRefOption[]>;
  /** Time and actor of the last save; null before the first one. */
  loadStamp: () => Promise<{
    updatedAt: Date;
    updatedBy: string | null;
  } | null>;
  recordTest: (
    channelId: SearchAdapterType,
    tested: {
      channelCredentialVersion: number;
      credentialVersion: number | null;
      revision: number;
    },
    result: {
      durationMs: number;
      errorCode: string | null;
      status: "failed" | "passed";
    }
  ) => Promise<boolean>;
  savePolicy: (input: SearchPolicySave) => Promise<{ revision: number }>;
};

export function productionSearchSettingsDeps(): SearchSettingsAdminDeps {
  return {
    ...productionSearchDeps(),
    credentialStatus: searchCredentialStatus,
    loadCredentialRefOptions: () => Promise.resolve([]),
    loadStamp: loadSearchSettingsStamp,
    recordTest: recordSearchChannelTest,
    savePolicy: saveSearchPolicy,
  };
}

type ChannelChecks = {
  accessReady: boolean;
  /** Present only when the channel is statically complete and accessible. */
  credential: SearchCredential | null;
  credentialStatus: SearchCredentialStatus;
};

/** Plugin access and credential resolution of every row; no provider is contacted. */
async function inspectChannels(
  deps: Pick<
    SearchSettingsAdminDeps,
    "accessReady" | "credentialStatus" | "loadPluginRefs" | "resolveCredential"
  >,
  rows: SearchChannelRecord[],
  services: SearchRegistry
): Promise<Map<SearchAdapterType, ChannelChecks>> {
  const entries = await Promise.all(
    rows.map(async (row) => {
      const complete = hasCompleteStaticConfig(row, services);
      const accessReady =
        complete && (await deps.accessReady(row, services).catch(() => false));
      const credential =
        complete && accessReady ? deps.resolveCredential(row) : null;
      return [
        row.id,
        {
          accessReady,
          credential,
          credentialStatus: deps.credentialStatus(row),
        },
      ] as const;
    })
  );
  return new Map(entries);
}

function toErrorCode(value: string | null): SearchErrorCode | null {
  if (value === null) {
    return null;
  }
  return (SEARCH_ERROR_CODES as readonly string[]).includes(value)
    ? (value as SearchErrorCode)
    : "provider_unavailable";
}

function toChannelView(
  row: SearchChannelRecord,
  checks: ChannelChecks,
  services: SearchRegistry
): SearchChannelView {
  const access: SearchChannelView["access"] = "ready";
  const credentialVersion = checks.credential?.version ?? null;
  const tested =
    row.testStatus !== null &&
    row.testedRevision !== null &&
    row.testedAt !== null;
  const changed =
    tested &&
    (row.testedRevision !== row.revision ||
      row.testedCredentialVersion !== credentialVersion);
  const testedAt = row.testedAt === null ? null : row.testedAt.toISOString();

  const state = evaluateSearchChannel(
    row,
    {
      accessReady: checks.accessReady,
      credentialAvailable: checks.credential !== null,
    },
    services
  );
  return {
    access,
    capabilities: services[row.id].adapter.capabilities,
    credential: {
      ref: row.credentialRef,
      source: row.credentialSource,
      status: checks.credentialStatus,
    },
    diagnostic: {
      durationMs: tested ? row.testDurationMs : null,
      errorCode: tested ? toErrorCode(row.testErrorCode) : null,
      status: tested
        ? changed
          ? "changed"
          : (row.testStatus as "failed" | "passed")
        : "untested",
      testedAt: tested ? testedAt : null,
    },
    enabled: row.enabled,
    id: row.id,
    modelCredential: services[row.id].modelCredential,
    name: services[row.id].name,
    piPackage: services[row.id].piPackage,
    publicConfig: {},
    reason: state.reason,
    registrationUrl: services[row.id].registrationUrl,
    revision: row.revision,
    valid: state.valid,
  };
}

/** The policy, every channel and its diagnostics, without any secret. */
export async function getSearchSettingsView(
  deps: SearchSettingsAdminDeps = productionSearchSettingsDeps()
): Promise<SearchSettingsView> {
  const [services, policy, stamp, refOptions] = await Promise.all([
    searchServices(deps),
    deps.loadPolicy(),
    deps.loadStamp(),
    deps.loadCredentialRefOptions(),
  ]);
  const rows = Object.keys(services).map(
    (id) =>
      policy.channels.find((row) => row.id === id) ?? defaultSearchChannel(id)
  );
  const checks = await inspectChannels(deps, rows, services);
  const states: Partial<Record<SearchAdapterType, SearchChannelState>> = {};
  for (const row of rows) {
    states[row.id] = evaluateSearchChannel(
      row,
      {
        accessReady: checks.get(row.id)?.accessReady ?? false,
        credentialAvailable: checks.get(row.id)?.credential !== null,
      },
      services
    );
  }
  const capability = evaluateSearchCapability(policy.settings, states);
  const { settings } = policy;
  return {
    channels: rows.map((row) =>
      toChannelView(
        row,
        checks.get(row.id) ?? {
          accessReady: false,
          credential: null,
          credentialStatus: "missing",
        },
        services
      )
    ),
    credentialRefs: refOptions.map((option) => ({
      credentialsConfigured: option.credentialsConfigured,
      displayName: option.displayName,
      enabled: option.enabled,
      id: option.id,
    })),
    policy: settings
      ? {
          enabled: settings.enabled,
          primaryChannelId: isSearchService(settings.primaryChannelId, services)
            ? settings.primaryChannelId
            : null,
        }
      : null,
    revision: settings?.revision ?? 0,
    status: settings?.enabled
      ? capability.capable
        ? "ready"
        : "needs_attention"
      : "disabled",
    updatedAt: stamp?.updatedAt.toISOString() ?? null,
  };
}

/**
 * Validates and atomically saves the policy and the submitted channels.
 * The revision is compared before any work and again inside the transaction,
 * so two editors cannot overwrite each other.
 */
export async function saveSearchSettings(
  body: SearchSettingsPatch,
  userId: string,
  deps: SearchSettingsAdminDeps = productionSearchSettingsDeps()
): Promise<SearchSettingsView> {
  const services = await searchServices(deps);
  if (
    body.channels.some((row) => !isSearchService(row.id, services)) ||
    (body.settings.primaryChannelId !== null &&
      !isSearchService(body.settings.primaryChannelId, services))
  ) {
    throw new SearchSettingsValidationError([{ code: "primary_unavailable" }]);
  }
  const policy = await deps.loadPolicy();
  if ((policy.settings?.revision ?? 0) !== body.expectedRevision) {
    throw new SearchSettingsConflictError();
  }
  const patches = new Map(
    body.channels.map((channel) => [channel.id, channel])
  );
  const rows = Object.keys(services).map((id) => {
    const saved = policy.channels.find((row) => row.id === id);
    return saved ?? defaultSearchChannel(id);
  });
  const refOptions = await deps.loadCredentialRefOptions();
  const credentialRefs = Object.fromEntries(
    refOptions.map((option) => [option.id, { providerKey: option.providerKey }])
  );
  // The policy as it will look after the save. A replaced credential counts
  // as available without being stored anywhere in this step.
  const next = rows.map((row) => {
    const patch = patches.get(row.id);
    return patch
      ? {
          ...row,
          credentialRef: patch.credentialRef,
          credentialSource: patch.credentialSource,
          credentialVersion:
            row.credentialVersion +
            (patch.credential.action === "keep" ? 0 : 1),
          enabled: patch.enabled,
          publicConfig: patch.publicConfig,
        }
      : row;
  });
  // Access and kept credentials are evaluated on those rows, so a changed
  // provider, package or reference counts.
  const checked = await inspectChannels(deps, next, services);
  const states: Partial<Record<SearchAdapterType, SearchChannelState>> = {};
  for (const row of next) {
    const action = patches.get(row.id)?.credential.action ?? "keep";
    const check = checked.get(row.id);
    states[row.id] = evaluateSearchChannel(
      row,
      {
        accessReady: check?.accessReady ?? false,
        credentialAvailable:
          action === "replace" ||
          (action === "keep" && check?.credential !== null),
      },
      services
    );
  }
  const settings = {
    ...body.settings,
  };
  const issues = validateSearchPolicyDraft({
    channels: next,
    credentialRefs,
    settings,
    states,
  });
  if (issues.length > 0) {
    throw new SearchSettingsValidationError(issues);
  }
  await deps.savePolicy({
    channels: body.channels.map(
      (channel): SearchChannelSave => ({
        credential:
          channel.credential.action === "replace"
            ? { action: "replace", apiKey: channel.credential.apiKey }
            : channel.credential,
        credentialRef: channel.credentialRef,
        credentialSource: channel.credentialSource,
        enabled: channel.enabled,
        id: channel.id,
        publicConfig: channel.publicConfig,
      })
    ),
    expectedRevision: body.expectedRevision,
    settings,
    userId,
  });
  return getSearchSettingsView(deps);
}

/**
 * One diagnostic of a saved channel: the same adapter and constraints as a
 * business call, one fixed public query, no fallback. The master switch and
 * the channel's own switch do not block it; it is an explicit admin action.
 * The result is recorded only if the channel did not change meanwhile.
 */
export async function testSearchChannel(
  channelId: SearchAdapterType,
  input: { expectedRevision: number },
  userId: string,
  deps: SearchSettingsAdminDeps = productionSearchSettingsDeps()
): Promise<SearchChannelTestResult> {
  const release = reserveDiagnostic(userId, channelId, deps.now());
  try {
    const policy = await deps.loadPolicy();
    const channel = policy.channels.find((row) => row.id === channelId);
    const services = await searchServices(deps, [channelId]);
    if (!channel || !isSearchService(channelId, services)) {
      throw new SearchChannelNotFoundError();
    }
    if (channel.revision !== input.expectedRevision) {
      throw new SearchSettingsConflictError();
    }
    const startedAt = deps.now();
    const durationMs = () => Math.max(0, Math.round(deps.now() - startedAt));
    type Outcome = Pick<
      SearchChannelTestResult,
      "errorCode" | "provider" | "status"
    >;
    const localFailure = (errorCode: SearchErrorCode): Outcome => ({
      errorCode,
      provider: null,
      status: "failed",
    });
    /** Records the outcome for the version that was tested, unless it changed. */
    const finish = async (
      outcome: Outcome,
      testedCredential: number | null
    ): Promise<SearchChannelTestResult> => {
      const applied = await deps.recordTest(
        channelId,
        {
          channelCredentialVersion: channel.credentialVersion,
          credentialVersion: testedCredential,
          revision: channel.revision,
        },
        {
          durationMs: durationMs(),
          errorCode: outcome.errorCode,
          status: outcome.status,
        }
      );
      return {
        ...outcome,
        applied,
        channelRevision: channel.revision,
        durationMs: durationMs(),
      };
    };

    // Local checks in policy order; each stops before the next one runs.
    if (!hasCompleteStaticConfig(channel, services)) {
      return finish(localFailure("search_unconfigured"), null);
    }
    const accessReady = await deps
      .accessReady(channel, services)
      .catch(() => false);
    if (!accessReady) {
      return finish(localFailure("search_unconfigured"), null);
    }
    const resolved = deps.resolveCredential(channel);
    if (!resolved) {
      return finish(localFailure("credential_unavailable"), null);
    }
    const adapter = deps.adapterFor(channel, resolved, services);
    if (!adapter) {
      return finish(localFailure("search_unconfigured"), null);
    }
    try {
      const result = await runSearchAdapter(
        adapter,
        DIAGNOSTIC_INPUT,
        resolved,
        AbortSignal.timeout(SEARCH_TOTAL_TIMEOUT_MS)
      );
      return finish(
        { errorCode: null, provider: result.provider, status: "passed" },
        resolved.version
      );
    } catch (error) {
      return finish(
        isSearchError(error)
          ? localFailure(error.code)
          : localFailure("provider_unavailable"),
        resolved.version
      );
    }
  } finally {
    release();
  }
}

type DiagnosticSlot = { running: boolean; started: number[] };
type DiagnosticSlots = Map<string, DiagnosticSlot>;

const shared = globalThis as typeof globalThis & {
  piworkSearchDiagnosticSlots?: DiagnosticSlots;
};
const diagnosticSlots: DiagnosticSlots =
  shared.piworkSearchDiagnosticSlots ?? new Map();
shared.piworkSearchDiagnosticSlots = diagnosticSlots;

/**
 * Process-local protection of the diagnostic, which costs a real provider
 * call: one at a time per administrator and channel, three a minute.
 */
function reserveDiagnostic(
  userId: string,
  channelId: SearchAdapterType,
  now: number
): () => void {
  const key = `${userId}\u0000${channelId}`;
  const slot = diagnosticSlots.get(key);
  const started =
    slot?.started.filter((at) => now - at < DIAGNOSTIC_WINDOW_MS) ?? [];
  if (slot?.running || started.length >= SEARCH_DIAGNOSTICS_PER_MINUTE) {
    throw new SearchSettingsRateLimitedError();
  }
  diagnosticSlots.set(key, { running: true, started: [...started, now] });
  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    const current = diagnosticSlots.get(key);
    if (current) {
      current.running = false;
    }
  };
}

/** Test hook: forgets every tracked diagnostic. */
export function resetSearchDiagnosticsForTests(): void {
  diagnosticSlots.clear();
}
