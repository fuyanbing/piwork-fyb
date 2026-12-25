import {
  buildSearchSettingsPatch,
  draftFromView,
  type SearchChannelDraft,
  type SearchSettingsDraft,
} from "./search-settings-draft";
import type { SearchSettingsPatch } from "./search-settings-schema";
import type {
  SearchChannelView,
  SearchSettingsView,
} from "./search-settings-view";

/** Only services returned by the settings endpoint can be selected. */
export function selectSearchService(
  draft: SearchSettingsDraft,
  value: string
): SearchSettingsDraft {
  if (!value) {
    return { ...draft, primaryChannelId: "" };
  }
  if (!Object.hasOwn(draft.channels, value)) {
    return draft;
  }
  const id = value;
  return {
    ...draft,
    channels: {
      ...draft.channels,
      [id]: { ...draft.channels[id], enabled: true },
    },
    primaryChannelId: id,
  };
}

export function setSearchEnabled(
  draft: SearchSettingsDraft,
  enabled: boolean
): SearchSettingsDraft {
  const id = draft.primaryChannelId;
  const next = { ...draft, enabled };
  if (!enabled || !id || draft.channels[id].enabled) {
    return next;
  }
  return {
    ...next,
    channels: {
      ...draft.channels,
      [id]: { ...draft.channels[id], enabled: true },
    },
  };
}

export type SearchServiceState =
  /** Selected, switched on and able to serve. */
  | "active"
  /** Selected and switched on, but it cannot serve right now. */
  | "attention"
  /** A saved credential, not selected. */
  | "configured"
  /** No usable credential saved. */
  | "unconfigured";

/** How one installed search service looks to the administrator. */
export function searchServiceState(
  service: Pick<SearchChannelView, "credential" | "id" | "valid">,
  policy: SearchSettingsView["policy"]
): SearchServiceState {
  if (policy?.enabled && policy.primaryChannelId === service.id) {
    return service.valid ? "active" : "attention";
  }
  return service.credential.status === "configured"
    ? "configured"
    : "unconfigured";
}

export type SearchSwitchSummary =
  | { enabled: false }
  | {
      enabled: true;
      state: "attention" | "ready";
      /** Null when the selected service is no longer installed. */
      serviceName: string | null;
    };

/** What the switch reports about the saved policy; nothing is read from a draft. */
export function searchSwitchSummary(
  view: Pick<SearchSettingsView, "channels" | "policy">
): SearchSwitchSummary {
  const { policy } = view;
  if (!policy?.enabled) {
    return { enabled: false };
  }
  const selected = view.channels.find(
    (channel) => channel.id === policy.primaryChannelId
  );
  return {
    enabled: true,
    serviceName: selected?.name ?? null,
    state: selected?.valid ? "ready" : "attention",
  };
}

/**
 * The master switch alone: the selection and every credential are kept.
 * Switched on while no service is selected, it takes the first one that can
 * serve, because the page has no separate "select a service" control. The
 * server still judges the result: when nothing can serve, the save is refused.
 */
export function buildSearchSwitchPatch(
  base: SearchSettingsView,
  enabled: boolean
): SearchSettingsPatch | null {
  const draft = draftFromView(base);
  const selected = base.channels.some(
    (channel) => channel.id === draft.primaryChannelId
  );
  if (!enabled || selected) {
    return buildSearchSettingsPatch(base, setSearchEnabled(draft, enabled));
  }
  const ready = base.channels.find((channel) => channel.valid);
  return buildSearchSettingsPatch(
    base,
    setSearchEnabled(selectSearchService(draft, ready?.id ?? ""), true)
  );
}

export type SearchServiceSaveIntent =
  /** Save the credential; the policy stays as it is. */
  | "credential"
  /** Save and make this service the selected one, with search switched on. */
  | "enable"
  /** Save the credential; the caller then runs the diagnostic. */
  | "test";

/**
 * The request of one service's dialog. Only the edited service travels with
 * it. Null when nothing would change.
 */
export function buildSearchServicePatch(
  base: SearchSettingsView,
  serviceId: string,
  edit: SearchChannelDraft,
  intent: SearchServiceSaveIntent
): SearchSettingsPatch | null {
  const draft = draftFromView(base);
  if (!Object.hasOwn(draft.channels, serviceId)) {
    return null;
  }
  draft.channels[serviceId] = edit;
  return buildSearchSettingsPatch(
    base,
    intent === "enable"
      ? setSearchEnabled(selectSearchService(draft, serviceId), true)
      : draft
  );
}
