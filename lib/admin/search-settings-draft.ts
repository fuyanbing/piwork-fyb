import type { SearchAdapterType } from "@/lib/search/adapter-types";
import type { SearchSettingsPatch } from "./search-settings-schema";
import type {
  SearchChannelView,
  SearchSettingsView,
} from "./search-settings-view";

/**
 * Draft of the admin form (design doc §4.3). Edits stay in the browser until
 * "save" submits the policy and edited services in one request. The
 * server remains the judge of the policy; nothing here decides validity.
 */

export type SearchChannelDraft = {
  /** An explicit intent to remove the saved key; an empty input never clears it. */
  clearCredential: boolean;
  credentialRef: string | null;
  credentialSource: "dedicated" | "model-plugin";
  enabled: boolean;
  /** A new key; empty keeps the saved one. It is never prefilled. */
  replacement: string;
};

export type SearchSettingsDraft = {
  channels: Record<SearchAdapterType, SearchChannelDraft>;
  enabled: boolean;
  primaryChannelId: SearchAdapterType | "";
};

type ChannelSave = SearchSettingsPatch["channels"][number];

export function draftFromView(view: SearchSettingsView): SearchSettingsDraft {
  const entries = view.channels.map((channel) => [
    channel.id,
    {
      clearCredential: false,
      credentialRef: channel.credential.ref,
      credentialSource: channel.credential.source,
      enabled: channel.enabled,
      replacement: "",
    },
  ]);
  return {
    channels: Object.fromEntries(entries) as SearchSettingsDraft["channels"],
    enabled: view.policy?.enabled ?? false,
    primaryChannelId: view.policy?.primaryChannelId ?? "",
  };
}

function channelSave(
  saved: SearchChannelView,
  edit: SearchChannelDraft
): ChannelSave {
  // Only a dedicated credential can be replaced or cleared; a referenced
  // installation lends its own key, and a dedicated source has no reference.
  const dedicated = edit.credentialSource === "dedicated";

  const credential: ChannelSave["credential"] =
    dedicated && edit.replacement
      ? { action: "replace", apiKey: edit.replacement }
      : dedicated && edit.clearCredential
        ? { action: "clear" }
        : { action: "keep" };
  return {
    credential,
    credentialRef: dedicated ? null : edit.credentialRef,
    credentialSource: "dedicated",
    enabled: edit.enabled,
    id: saved.id,
    publicConfig: {},
  };
}

/** Whether the draft of one channel differs from what is saved. */
export function isSearchChannelDirty(
  saved: SearchChannelView,
  edit: SearchChannelDraft
): boolean {
  const next = channelSave(saved, edit);
  return (
    next.credential.action !== "keep" ||
    next.credentialRef !== saved.credential.ref ||
    next.credentialSource !== saved.credential.source ||
    next.enabled !== saved.enabled
  );
}

/** Builds a revision-checked save containing only edited service credentials. */
export function buildSearchSettingsPatch(
  base: SearchSettingsView,
  draft: SearchSettingsDraft
): SearchSettingsPatch | null {
  const settings: SearchSettingsPatch["settings"] = {
    enabled: draft.enabled,
    primaryChannelId: draft.primaryChannelId || null,
  };
  // Before the first save the effective policy is the default one: switched
  // off, nothing selected. A draft that still matches it asks for nothing.
  const saved = base.policy ?? {
    enabled: false,
    primaryChannelId: null,
  };
  const policyChanged =
    saved.enabled !== settings.enabled ||
    saved.primaryChannelId !== settings.primaryChannelId;
  if (
    !policyChanged &&
    !base.channels.some((c) => isSearchChannelDirty(c, draft.channels[c.id]))
  ) {
    return null;
  }
  return {
    channels: base.channels
      .filter((channel) =>
        isSearchChannelDirty(channel, draft.channels[channel.id])
      )
      .map((channel) => channelSave(channel, draft.channels[channel.id])),
    expectedRevision: base.revision,
    settings,
  };
}
