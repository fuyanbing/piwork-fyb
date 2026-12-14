import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSearchServicePatch,
  buildSearchSwitchPatch,
  searchServiceState,
  searchSwitchSummary,
  selectSearchService,
} from "@/lib/admin/search-service-selection";
import {
  buildSearchSettingsPatch,
  draftFromView,
  type SearchSettingsDraft,
} from "@/lib/admin/search-settings-draft";
import { searchSettingsPatchSchema } from "@/lib/admin/search-settings-schema";
import type {
  SearchChannelView,
  SearchSettingsView,
} from "@/lib/admin/search-settings-view";

/** A search service is identified by the UUID of its package installation. */
const DEEPSEEK = "10000000-0000-4000-8000-000000000001";
const TAVILY = "10000000-0000-4000-8000-000000000002";
const BRAVE = "10000000-0000-4000-8000-000000000003";
const EXA = "10000000-0000-4000-8000-000000000004";
const UNINSTALLED = "10000000-0000-4000-8000-0000000000ff";

function service(
  id: string,
  overrides: Partial<SearchChannelView> = {}
): SearchChannelView {
  return {
    access: "ready",
    capabilities: {
      expandsBracketedQuery: false,
      hasPublishedDates: true,
      internalRetry: "none",
      maxExternalRequests: 1,
      maxQueryLength: 500,
      recency: "strict",
      timeoutMs: 12_000,
    },
    credential: { ref: null, source: "dedicated", status: "missing" },
    diagnostic: {
      durationMs: null,
      errorCode: null,
      status: "untested",
      testedAt: null,
    },
    enabled: true,
    id,
    modelCredential: false,
    name: id,
    publicConfig: {},
    reason: "credential_unavailable",
    registrationUrl: "https://provider.org/",
    revision: 0,
    valid: false,
    ...overrides,
  };
}

const configuredKey = {
  ref: null,
  source: "dedicated",
  status: "configured",
} as const;
const savedTavily = service(TAVILY, {
  credential: configuredKey,
  name: "Tavily",
  reason: null,
  valid: true,
});
/** A saved key that cannot serve right now. */
const brokenBrave = service(BRAVE, {
  credential: configuredKey,
  name: "Brave",
  valid: false,
});

const view: SearchSettingsView = {
  channels: [DEEPSEEK, TAVILY, BRAVE, EXA].map((id) => service(id)),
  credentialRefs: [],
  policy: { enabled: false, primaryChannelId: null },
  revision: 3,
  status: "disabled",
  updatedAt: null,
};
const draftOf = (source: SearchSettingsView): SearchSettingsDraft =>
  draftFromView(source);

test("unchanged drafts do not save; service selection saves only policy", () => {
  const draft = draftOf(view);
  assert.equal(buildSearchSettingsPatch(view, draft), null);
  const patch = buildSearchSettingsPatch(
    view,
    selectSearchService(draft, BRAVE)
  );
  assert.ok(patch);
  assert.equal(patch.expectedRevision, 3);
  assert.equal(patch.settings.primaryChannelId, BRAVE);
  assert.deepEqual(patch.channels, []);
});
test("new keys only travel with their own service, empty input keeps and clearing is explicit", () => {
  const draft = selectSearchService(draftOf(view), BRAVE);
  draft.channels[BRAVE].replacement = "brave-only-key";
  const exa = selectSearchService(draft, EXA);
  assert.equal(exa.channels[EXA].replacement, "");
  const patch = buildSearchSettingsPatch(view, exa);
  assert.ok(patch);
  assert.equal(patch.channels.length, 1);
  assert.equal(patch.channels[0].id, BRAVE);
  assert.deepEqual(patch.channels[0].credential, {
    action: "replace",
    apiKey: "brave-only-key",
  });
  assert.equal(searchSettingsPatchSchema.safeParse(patch).success, true);
  draft.channels[BRAVE].replacement = "";
  draft.channels[BRAVE].clearCredential = true;
  assert.deepEqual(
    buildSearchSettingsPatch(view, draft)?.channels[0].credential,
    { action: "clear" }
  );
});
test("registry-only choices and unsupported requests are rejected", () => {
  const draft = draftOf(view);
  assert.equal(selectSearchService(draft, "unknown"), draft);
  const patch = buildSearchSettingsPatch(
    view,
    selectSearchService(draft, TAVILY)
  );
  assert.ok(patch);
  assert.equal(
    searchSettingsPatchSchema.safeParse({
      ...patch,
      settings: { ...patch.settings, extra: true },
    }).success,
    false
  );
  assert.equal(
    searchSettingsPatchSchema.safeParse({
      ...patch,
      settings: { ...patch.settings, primaryChannelId: "tavily" },
    }).success,
    false,
    "a service is an installation UUID, not a name"
  );
  assert.equal(
    searchSettingsPatchSchema.safeParse({
      ...patch,
      channels: [
        {
          ...patch.channels[0],
          credential: { action: "keep" },
          credentialRef: null,
          credentialSource: "dedicated",
          enabled: true,
          id: BRAVE,
          publicConfig: { endpoint: "https://example.org" },
        },
      ],
    }).success,
    false
  );
});
test("one service's dialog saves only that service; only enabling moves the policy", () => {
  const edit = draftOf(view).channels[TAVILY];
  edit.replacement = "tavily-only-key";
  const credential = buildSearchServicePatch(view, TAVILY, edit, "credential");
  assert.deepEqual(credential?.settings, {
    enabled: false,
    primaryChannelId: null,
  });
  assert.equal(credential?.channels.length, 1);
  assert.equal(credential?.channels[0].id, TAVILY);
  assert.equal(searchSettingsPatchSchema.safeParse(credential).success, true);
  // Saving before a diagnostic is the same request.
  assert.deepEqual(
    buildSearchServicePatch(view, TAVILY, edit, "test"),
    credential
  );
  assert.deepEqual(buildSearchServicePatch(view, TAVILY, edit, "enable"), {
    channels: credential?.channels,
    expectedRevision: 3,
    settings: { enabled: true, primaryChannelId: TAVILY },
  });
  // Nothing edited: there is nothing to save.
  assert.equal(
    buildSearchServicePatch(
      view,
      TAVILY,
      draftOf(view).channels[TAVILY],
      "credential"
    ),
    null
  );
  // A service the settings endpoint did not report cannot be saved.
  assert.equal(
    buildSearchServicePatch(view, UNINSTALLED, edit, "credential"),
    null
  );
});
test("the switch saves the policy alone and keeps the selection and the keys", () => {
  const off = { ...view, policy: { enabled: false, primaryChannelId: BRAVE } };
  assert.equal(buildSearchSwitchPatch(view, false), null);
  assert.deepEqual(buildSearchSwitchPatch(off, true), {
    channels: [],
    expectedRevision: 3,
    settings: { enabled: true, primaryChannelId: BRAVE },
  });
  const on = { ...off, policy: { enabled: true, primaryChannelId: BRAVE } };
  assert.deepEqual(buildSearchSwitchPatch(on, false)?.settings, {
    enabled: false,
    primaryChannelId: BRAVE,
  });
  assert.equal(buildSearchSwitchPatch(on, true), null);
});
test("switched on with nothing selected, the switch takes the first service that can serve", () => {
  // Services an admin only saved and tested: keys are kept, nothing is selected.
  const unselected: SearchSettingsView = {
    ...view,
    channels: [service(DEEPSEEK), brokenBrave, savedTavily],
  };
  assert.deepEqual(buildSearchSwitchPatch(unselected, true), {
    channels: [],
    expectedRevision: 3,
    settings: { enabled: true, primaryChannelId: TAVILY },
  });
  // A selection the page no longer knows (its package is gone) is not kept.
  const gone = {
    ...unselected,
    policy: { enabled: false, primaryChannelId: UNINSTALLED },
  };
  assert.equal(
    buildSearchSwitchPatch(gone, true)?.settings.primaryChannelId,
    TAVILY
  );
  // Nothing can serve: the request still goes out, and the server refuses it.
  assert.deepEqual(buildSearchSwitchPatch(view, true)?.settings, {
    enabled: true,
    primaryChannelId: null,
  });
});
test("a service is in use, needs attention, is configured or not configured", () => {
  const on = (id: string) => ({ enabled: true, primaryChannelId: id });
  assert.equal(searchServiceState(savedTavily, on(TAVILY)), "active");
  assert.equal(searchServiceState(brokenBrave, on(BRAVE)), "attention");
  assert.equal(searchServiceState(savedTavily, on(BRAVE)), "configured");
  assert.equal(searchServiceState(service(EXA), on(TAVILY)), "unconfigured");
  assert.equal(
    searchServiceState(savedTavily, {
      enabled: false,
      primaryChannelId: TAVILY,
    }),
    "configured"
  );
  assert.equal(searchServiceState(savedTavily, null), "configured");
});
test("the switch reports the saved policy, never a draft", () => {
  assert.deepEqual(searchSwitchSummary(view), { enabled: false });
  const active: SearchSettingsView = {
    ...view,
    channels: [savedTavily, brokenBrave],
    policy: { enabled: true, primaryChannelId: TAVILY },
  };
  assert.deepEqual(searchSwitchSummary(active), {
    enabled: true,
    serviceName: "Tavily",
    state: "ready",
  });
  assert.deepEqual(
    searchSwitchSummary({
      ...active,
      policy: { enabled: true, primaryChannelId: BRAVE },
    }),
    { enabled: true, serviceName: "Brave", state: "attention" }
  );
  // The selected service was uninstalled: switched on, but nothing serves.
  assert.deepEqual(
    searchSwitchSummary({
      ...active,
      channels: [savedTavily],
      policy: { enabled: true, primaryChannelId: BRAVE },
    }),
    { enabled: true, serviceName: null, state: "attention" }
  );
});
