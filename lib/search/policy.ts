import type { SearchChannelRecord } from "@/lib/db/schema";
import type { SearchAdapterType } from "./adapter-types";
import type { SearchErrorCode } from "./errors";
import { isSearchService, type SearchRegistry } from "./registry";

/**
 * Pure policy rules of the unified search gateway (design doc §4.3, §5.1).
 * Nothing here reads the database or contacts a provider: callers pass the
 * committed policy together with the results of the local checks.
 */

/** Logical searches one run may make, by session shape (design doc §5.6). */
export const SEARCH_RUN_LIMITS = {
  /** Workspace without a sandbox, in-process. */
  "in-process": 20,
  /** No workspace, in-process. */
  lightweight: 6,
  sandbox: 20,
} as const;

/** Session shapes that can call the gateway; recorded on every call record. */
export type SearchLane = keyof typeof SEARCH_RUN_LIMITS;

export type SearchSettingsPolicy = {
  enabled: boolean;
  primaryChannelId: string | null;
  revision: number;
};

export type SearchPolicy = {
  channels: SearchChannelRecord[];
  settings: SearchSettingsPolicy | null;
};

/** Result of the local "currently valid" check of one channel. */
export type SearchChannelState = {
  /** First failing check in evaluation order; null when the channel is valid. */
  reason: SearchErrorCode | null;
  valid: boolean;
};

export function validSearchChannel(): SearchChannelState {
  return { reason: null, valid: true };
}

/**
 * The channel row as it looks before any save. The table only holds channels
 * an admin has saved, while the admin view and the save merge include unconfigured services.
 */
export function defaultSearchChannel(
  id: SearchAdapterType
): SearchChannelRecord {
  return {
    credentialRef: null,
    credentialSource: "dedicated",
    credentialVersion: 0,
    enabled: true,
    encryptedCredentials: null,
    id,
    publicConfig: {},
    revision: 0,
    testDurationMs: null,
    testErrorCode: null,
    testedAt: null,
    testedCredentialVersion: null,
    testedRevision: null,
    testStatus: null,
  };
}

/**
 * Static configuration completeness: everything an admin configures, before
 * credentials and plugin access are taken into account. A disabled or unused
 * channel may be incomplete; it simply cannot be used while it is.
 */
export function hasCompleteStaticConfig(
  channel: Pick<
    SearchChannelRecord,
    "credentialRef" | "credentialSource" | "id" | "publicConfig"
  >,
  services?: SearchRegistry
): boolean {
  return (
    isSearchService(channel.id, services) &&
    channel.credentialSource === "dedicated" &&
    channel.credentialRef === null
  );
}

/**
 * Local "currently valid" check: enabled, static configuration complete,
 * access ready, credential available. No provider is contacted.
 */
export function evaluateSearchChannel(
  channel: SearchChannelRecord | undefined,
  checks: { accessReady: boolean; credentialAvailable: boolean },
  services?: SearchRegistry
): SearchChannelState {
  if (!channel) {
    return { reason: "search_unconfigured", valid: false };
  }
  if (!channel.enabled) {
    return { reason: "channel_disabled", valid: false };
  }
  if (!hasCompleteStaticConfig(channel, services)) {
    return { reason: "search_unconfigured", valid: false };
  }
  if (!checks.accessReady) {
    return { reason: "search_unconfigured", valid: false };
  }
  if (!checks.credentialAvailable) {
    return { reason: "credential_unavailable", valid: false };
  }
  return validSearchChannel();
}

export type SearchCapability =
  | { capable: false; reason: "disabled" | "unconfigured" }
  | { capable: true; channel: SearchAdapterType };

export function evaluateSearchCapability(
  settings: SearchSettingsPolicy | null,
  states: Partial<Record<string, SearchChannelState>>
): SearchCapability {
  if (!settings?.enabled) {
    return { capable: false, reason: "disabled" };
  }
  const id = settings.primaryChannelId;
  return id && Object.hasOwn(states, id) && states[id]?.valid
    ? { capable: true, channel: id }
    : { capable: false, reason: "unconfigured" };
}

export type SearchPolicyIssue =
  | { channelId: SearchAdapterType; code: "channel_in_use" }
  | { channelId: SearchAdapterType; code: "credential_ref_not_allowed" }
  | { channelId: SearchAdapterType; code: "credential_source_not_allowed" }
  | { code: "primary_unavailable" };

/** The policy as it will look after the save, with live checks already done. */
export type SearchPolicyDraft = {
  channels: SearchChannelRecord[];
  /** Installations the draft's `model-plugin` references point at, by id. */
  credentialRefs: Record<string, { providerKey: string } | undefined>;
  settings: {
    enabled: boolean;
    primaryChannelId: SearchAdapterType | null;
  };
  states: Partial<Record<SearchAdapterType, SearchChannelState>>;
};

/**
 * When search is enabled, the selected channel must be usable. Credentials
 * still obey the source and reference rules while search is off.
 */
export function validateSearchPolicyDraft(
  draft: SearchPolicyDraft
): SearchPolicyIssue[] {
  const { settings, states } = draft;
  const selected = settings.primaryChannelId;
  const issues: SearchPolicyIssue[] = [];
  if (settings.enabled && !(selected && states[selected]?.valid)) {
    const channel = draft.channels.find((row) => row.id === selected);
    issues.push(
      channel && !channel.enabled
        ? { channelId: channel.id, code: "channel_in_use" }
        : { code: "primary_unavailable" }
    );
  }
  for (const channel of draft.channels) {
    if (channel.credentialSource !== "dedicated") {
      issues.push({
        channelId: channel.id,
        code: "credential_source_not_allowed",
      });
    }
    if (channel.credentialRef !== null) {
      issues.push({
        channelId: channel.id,
        code: "credential_ref_not_allowed",
      });
    }
  }
  return issues;
}
