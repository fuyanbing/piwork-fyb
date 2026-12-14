// biome-ignore-all lint/suspicious/useAwait: Test doubles implement the admin service's async contracts without awaiting.
// biome-ignore-all lint/performance/noAwaitInLoops: Quota and failure cases are separate diagnostics and must run in order.
import "../../support/runtime-env";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { build } from "esbuild";
import {
  getSearchSettingsView,
  isSearchSettingsConflict,
  resetSearchDiagnosticsForTests,
  SEARCH_DIAGNOSTICS_PER_MINUTE,
  SearchChannelNotFoundError,
  type SearchSettingsAdminDeps,
  SearchSettingsRateLimitedError,
  SearchSettingsValidationError,
  saveSearchSettings,
  testSearchChannel,
} from "@/lib/admin/search-settings";
import {
  type SearchSettingsPatch,
  searchSettingsPatchSchema,
} from "@/lib/admin/search-settings-schema";
import { searchSettingsViewSchema } from "@/lib/admin/search-settings-view";
import type { SearchChannelRecord } from "@/lib/db/schema";
import {
  type SearchChannelSave,
  type SearchCredentialRefOption,
  type SearchPolicySave,
  SearchSettingsConflictError,
} from "@/lib/db/search-settings-queries";
import { bundledPiPackages } from "@/lib/pi-packages/bundled";
import { readWebSearchManifest } from "@/lib/pi-packages/web-search";
import { loadSearchCapability } from "@/lib/search/capability";
import { SearchError } from "@/lib/search/errors";
import { createSearchGateway } from "@/lib/search/gateway";
import { installedSearchServices } from "@/lib/search/installed-services";
import { defaultSearchChannel } from "@/lib/search/policy";
import { productionSearchDeps } from "@/lib/search/runtime";
import {
  createSearchHarness,
  defaultAdapters,
  EMPTY_RESULT,
  type FakeAdapter,
  fakeAdapter,
  type SearchHarness,
  searchChannel,
  searchSettings,
} from "../../support/search-fixtures";

/**
 * Admin domain of the managed web search (design doc §4, §7.2). The policy,
 * adapters, plugin access, credential status and the store are injected, so
 * nothing here reaches a database, a plugin or a provider.
 */

const ADMIN = "00000000-0000-4000-8000-0000000000aa";
const OTHER_ADMIN = "00000000-0000-4000-8000-0000000000ab";
/** Services as the HTTP boundary names them: installation UUIDs. */
const DEEPSEEK = "10000000-0000-4000-8000-000000000001";
const BRAVE = "10000000-0000-4000-8000-000000000002";
const SECRET = "sk-test-not-for-the-view";

function patch(
  overrides: Partial<SearchSettingsPatch> = {}
): SearchSettingsPatch {
  return {
    channels: [],
    expectedRevision: 0,
    settings: {
      enabled: false,
      primaryChannelId: null,
    },
    ...overrides,
  };
}

function channelPatch(
  overrides: Partial<SearchSettingsPatch["channels"][number]> = {}
): SearchSettingsPatch["channels"][number] {
  return {
    credential: { action: "keep" },
    credentialRef: null,
    credentialSource: "dedicated",
    enabled: true,
    id: "deepseek",
    publicConfig: {},
    ...overrides,
  };
}

type AdminHarness = {
  deps: SearchSettingsAdminDeps;
  harness: SearchHarness;
  refOptions: SearchCredentialRefOption[];
  saved: SearchPolicySave[];
};

/** The gateway harness plus an in-memory store for the admin-only operations. */
function adminHarness(
  options: Parameters<typeof createSearchHarness>[0] = {}
): AdminHarness {
  const harness = createSearchHarness(options);
  const refOptions: SearchCredentialRefOption[] = [];
  const saved: SearchPolicySave[] = [];
  let stamp: { updatedAt: Date; updatedBy: string | null } | null = null;
  // A saved secret is a credential of that channel, never text kept in a row.
  const applySave = (
    prior: SearchChannelRecord,
    draft: SearchChannelSave
  ): SearchChannelRecord => {
    const { action } = draft.credential;
    if (action === "replace") {
      harness.credentials.add(draft.id);
    }
    if (action === "clear") {
      harness.credentials.delete(draft.id);
    }
    return {
      ...prior,
      credentialRef: draft.credentialRef,
      credentialSource: draft.credentialSource,
      credentialVersion: prior.credentialVersion + (action === "keep" ? 0 : 1),
      enabled: draft.enabled,
      encryptedCredentials: null,
      publicConfig: draft.publicConfig,
      revision: prior.revision + 1,
    };
  };
  const deps: SearchSettingsAdminDeps = {
    ...harness.deps,
    credentialStatus: (channel) =>
      channel.credentialSource === "model-plugin"
        ? channel.credentialRef === null
          ? "missing"
          : harness.credentials.has(channel.id)
            ? "configured"
            : "reference_invalid"
        : harness.credentials.has(channel.id)
          ? "configured"
          : "missing",
    loadCredentialRefOptions: async () => refOptions,
    loadStamp: async () => (stamp ? { ...stamp } : null),
    recordTest: async (channelId, tested, result) => {
      const row = harness.policy.channels.find(
        (channel) => channel.id === channelId
      );
      if (
        !row ||
        row.revision !== tested.revision ||
        row.credentialVersion !== tested.channelCredentialVersion
      ) {
        return false;
      }
      Object.assign(row, {
        testDurationMs: result.durationMs,
        testErrorCode: result.errorCode,
        testedAt: new Date(harness.clock),
        testedCredentialVersion: tested.credentialVersion,
        testedRevision: tested.revision,
        testStatus: result.status,
      });
      return true;
    },
    // Like the real resolver, a dedicated credential carries the row's version.
    resolveCredential: (channel, plugin) => {
      const credential = harness.deps.resolveCredential(channel, plugin);
      return credential && channel.credentialSource === "dedicated"
        ? { ...credential, version: channel.credentialVersion }
        : credential;
    },
    savePolicy: async (input) => {
      const current = harness.policy.settings?.revision ?? 0;
      if (current !== input.expectedRevision) {
        throw new SearchSettingsConflictError();
      }
      saved.push(input);
      const channels = harness.policy.channels.map((prior) => {
        const draft = input.channels.find((row) => row.id === prior.id);
        return draft ? applySave(prior, draft) : prior;
      });
      for (const draft of input.channels) {
        if (!channels.some((row) => row.id === draft.id)) {
          channels.push(applySave(defaultSearchChannel(draft.id), draft));
        }
      }
      harness.policy = {
        channels,
        settings: { ...input.settings, revision: current + 1 },
      };
      stamp = {
        updatedAt: new Date(harness.clock),
        updatedBy: input.userId,
      };
      return { revision: current + 1 };
    },
  };
  return { deps, harness, refOptions, saved };
}

const channelOf =
  (view: Awaited<ReturnType<typeof getSearchSettingsView>>) => (id: string) => {
    const channel = view.channels.find((row) => row.id === id);
    assert.ok(channel, id);
    return channel;
  };

const externalCalls = (harness: SearchHarness) =>
  [...harness.adapters.values()].reduce(
    (total, adapter) => total + adapter.calls.length,
    0
  );

test("the summary follows the switch and the channel that can serve", async () => {
  const { deps, harness } = adminHarness();
  assert.equal((await getSearchSettingsView(deps)).status, "ready");

  // An old backup can still appear in the database, but the selected service determines availability.
  harness.policy = {
    channels: [
      searchChannel({ enabled: false }),
      searchChannel({ id: "tavily" }),
    ],
    settings: searchSettings({}),
  };
  harness.credentials.add("tavily");
  assert.equal((await getSearchSettingsView(deps)).status, "needs_attention");
  assert.equal(
    channelOf(await getSearchSettingsView(deps))("tavily").valid,
    true
  );

  // Nothing can serve.
  harness.credentials.delete("tavily");
  const idle = await getSearchSettingsView(deps);
  assert.equal(idle.status, "needs_attention");
  assert.equal(channelOf(idle)("tavily").reason, "credential_unavailable");

  harness.policy = {
    ...harness.policy,
    settings: searchSettings({ enabled: false }),
  };
  assert.equal((await getSearchSettingsView(deps)).status, "disabled");
});

test("a stale revision is a conflict and nothing is written", async () => {
  const { deps, saved } = adminHarness();
  await assert.rejects(
    saveSearchSettings(patch({ expectedRevision: 2 }), ADMIN, deps),
    isSearchSettingsConflict
  );
  assert.equal(saved.length, 0);
});

test("an incomplete configuration may be saved while nothing uses it", async () => {
  const { deps, saved } = adminHarness({
    policy: { channels: [], settings: null },
  });
  const view = await saveSearchSettings(
    patch({
      channels: [
        channelPatch({ credential: { action: "clear" }, enabled: false }),
        channelPatch({ enabled: false, id: "brave" }),
      ],
    }),
    ADMIN,
    deps
  );
  assert.equal(saved.length, 1);
  assert.equal(view.revision, 1);
  assert.equal(view.status, "disabled");
  assert.equal(channelOf(view)("brave").access, "ready");
  assert.equal(channelOf(view)("deepseek").credential.status, "missing");
  assert.equal(view.updatedAt, "1970-01-01T00:16:40.000Z");
});

test("a diagnostic is one fixed query on the saved channel, recorded for the version tested", async () => {
  const { deps, harness } = adminHarness({ adapters: defaultAdapters() });
  resetSearchDiagnosticsForTests();
  const result = await testSearchChannel(
    "deepseek",
    { expectedRevision: 0 },
    ADMIN,
    deps
  );
  assert.deepEqual(result, {
    applied: true,
    channelRevision: 0,
    durationMs: 0,
    errorCode: null,
    provider: "deepseek",
    status: "passed",
  });
  const [call, ...rest] = harness.adapters.get("deepseek")?.calls ?? [];
  assert.equal(rest.length, 0);
  // The key of the saved channel, one public query and the smallest page.
  assert.deepEqual(
    {
      apiKey: call?.apiKey,
      limit: call?.limit,
      query: call?.query,
      recency: call?.recency,
    },
    {
      apiKey: "key-deepseek",
      limit: 1,
      query: "technology news",
      recency: undefined,
    }
  );
  const [row] = harness.policy.channels;
  // Diagnostics never count as configuration changes.
  assert.equal(row?.revision, 0);
  assert.equal(row?.testStatus, "passed");
  assert.equal(row?.testedRevision, 0);
  assert.equal(row?.testedCredentialVersion, 0);
  assert.equal(
    channelOf(await getSearchSettingsView(deps))("deepseek").diagnostic.status,
    "passed"
  );
  // A diagnostic is not a business call: no call record is written.
  assert.deepEqual(harness.records, []);
});

test("the diagnostic never falls back and reports the channel's own failure class", async () => {
  const { deps, harness } = adminHarness({
    adapters: {
      ...defaultAdapters(),
      deepseek: fakeAdapter(new SearchError("provider_auth_rejected"), {
        maxQueryLength: 128,
        recency: "approximate",
      }),
    },
    policy: {
      channels: [searchChannel(), searchChannel({ id: "tavily" })],
      settings: searchSettings({}),
    },
  });
  harness.credentials.add("tavily");
  resetSearchDiagnosticsForTests();
  const result = await testSearchChannel(
    "deepseek",
    { expectedRevision: 0 },
    ADMIN,
    deps
  );
  assert.equal(result.status, "failed");
  assert.equal(result.errorCode, "provider_auth_rejected");
  assert.equal(result.provider, null);
  assert.equal(result.applied, true);
  // A provider failure is reported on the tested channel.
  assert.equal(harness.adapters.get("tavily")?.calls.length, 0);
  assert.equal(
    harness.policy.channels[0]?.testErrorCode,
    "provider_auth_rejected"
  );
});

test("local failures are recorded with their class and make no external request", async () => {
  const cases: Array<{
    adapters?: Record<string, FakeAdapter>;
    arrange: (harness: SearchHarness) => void;
    expected: string;
    name: string;
    policy: SearchHarness["policy"];
  }> = [
    {
      arrange: (harness) => harness.accessReady.clear(),
      expected: "search_unconfigured",
      name: "the plugin is not installed",
      policy: {
        channels: [
          searchChannel({
            id: "brave",
            publicConfig: {},
          }),
        ],
        settings: searchSettings({ primaryChannelId: "brave" }),
      },
    },
    {
      arrange: (harness) => harness.credentials.clear(),
      expected: "credential_unavailable",
      name: "no credential is saved",
      policy: { channels: [searchChannel()], settings: searchSettings() },
    },
    {
      adapters: {},
      arrange: () => undefined,
      expected: "search_unconfigured",
      name: "the channel has no implementation",
      policy: { channels: [searchChannel()], settings: searchSettings() },
    },
  ];
  for (const testCase of cases) {
    resetSearchDiagnosticsForTests();
    const { deps, harness } = adminHarness({
      adapters: testCase.adapters ?? defaultAdapters(),
      policy: structuredClone(testCase.policy),
    });
    testCase.arrange(harness);
    const channelId = harness.policy.channels[0]?.id;
    assert.ok(channelId);
    const result = await testSearchChannel(
      channelId,
      { expectedRevision: 0 },
      ADMIN,
      deps
    );
    assert.equal(result.status, "failed", testCase.name);
    assert.equal(result.errorCode, testCase.expected, testCase.name);
    assert.equal(result.applied, true, testCase.name);
    assert.equal(externalCalls(harness), 0, testCase.name);
    const [row] = harness.policy.channels;
    assert.equal(row?.testStatus, "failed", testCase.name);
    assert.equal(row?.testErrorCode, testCase.expected, testCase.name);
    assert.equal(row?.testedCredentialVersion, null, testCase.name);
  }
});

test("the switches do not block the diagnostic; an unsaved channel cannot be tested", async () => {
  const { deps } = adminHarness({
    adapters: defaultAdapters(),
    policy: {
      channels: [searchChannel({ enabled: false })],
      settings: searchSettings({ enabled: false }),
    },
  });
  resetSearchDiagnosticsForTests();
  const result = await testSearchChannel(
    "deepseek",
    { expectedRevision: 0 },
    ADMIN,
    deps
  );
  assert.equal(result.status, "passed");
  await assert.rejects(
    testSearchChannel("tavily", { expectedRevision: 0 }, ADMIN, deps),
    SearchChannelNotFoundError
  );
});

test("the channel revision the administrator sees must be the saved one", async () => {
  const { deps, harness } = adminHarness({ adapters: defaultAdapters() });
  resetSearchDiagnosticsForTests();
  await assert.rejects(
    testSearchChannel("deepseek", { expectedRevision: 1 }, ADMIN, deps),
    isSearchSettingsConflict
  );
  assert.equal(externalCalls(harness), 0);
  assert.equal(harness.policy.channels[0]?.testStatus, null);
});

test("a result that arrives after the channel changed is not attached to the new configuration", async () => {
  const { deps, harness } = adminHarness({ adapters: defaultAdapters() });
  resetSearchDiagnosticsForTests();
  harness.adapters.set(
    "deepseek",
    fakeAdapter(async () => {
      const [row] = harness.policy.channels;
      assert.ok(row);
      // Another administrator saves while the provider answers.
      harness.policy.channels[0] = {
        ...row,
        credentialVersion: 1,
        revision: 1,
      };
      return { ...EMPTY_RESULT, provider: "deepseek" };
    })
  );
  const result = await testSearchChannel(
    "deepseek",
    { expectedRevision: 0 },
    ADMIN,
    deps
  );
  assert.equal(result.status, "passed");
  assert.equal(result.channelRevision, 0);
  assert.equal(result.applied, false);
  assert.equal(harness.policy.channels[0]?.testStatus, null);
});

test("one diagnostic at a time per administrator and channel, three a minute", async () => {
  const { deps, harness } = adminHarness({
    adapters: defaultAdapters(),
    policy: {
      channels: [searchChannel(), searchChannel({ id: "tavily" })],
      settings: searchSettings({ primaryChannelId: "deepseek" }),
    },
  });
  harness.credentials.add("tavily");
  resetSearchDiagnosticsForTests();
  let finish: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    finish = resolve;
  });
  harness.adapters.set(
    "deepseek",
    fakeAdapter(async () => {
      await gate;
      return { ...EMPTY_RESULT, provider: "deepseek" };
    })
  );
  const first = testSearchChannel(
    "deepseek",
    { expectedRevision: 0 },
    ADMIN,
    deps
  );
  await assert.rejects(
    testSearchChannel("deepseek", { expectedRevision: 0 }, ADMIN, deps),
    SearchSettingsRateLimitedError,
    "the same administrator cannot run two at once"
  );
  // Another administrator and another channel are independent.
  await testSearchChannel("tavily", { expectedRevision: 0 }, ADMIN, deps);
  finish();
  assert.equal((await first).status, "passed");

  // The window holds three starts in total, the first one included.
  const { deepseek } = defaultAdapters();
  assert.ok(deepseek);
  harness.adapters.set("deepseek", deepseek);
  for (let attempt = 1; attempt < SEARCH_DIAGNOSTICS_PER_MINUTE; attempt += 1) {
    await testSearchChannel("deepseek", { expectedRevision: 0 }, ADMIN, deps);
  }
  await assert.rejects(
    testSearchChannel("deepseek", { expectedRevision: 0 }, ADMIN, deps),
    SearchSettingsRateLimitedError,
    `${SEARCH_DIAGNOSTICS_PER_MINUTE} a minute`
  );
  await testSearchChannel(
    "deepseek",
    { expectedRevision: 0 },
    OTHER_ADMIN,
    deps
  );
  harness.clock += 60_000;
  assert.equal(
    (await testSearchChannel("deepseek", { expectedRevision: 0 }, ADMIN, deps))
      .status,
    "passed"
  );
});

test("a failing diagnostic releases its slot and is still counted", async () => {
  const { deps, harness } = adminHarness({
    adapters: { deepseek: fakeAdapter(new SearchError("search_timeout")) },
  });
  resetSearchDiagnosticsForTests();
  for (let attempt = 0; attempt < SEARCH_DIAGNOSTICS_PER_MINUTE; attempt += 1) {
    const result = await testSearchChannel(
      "deepseek",
      { expectedRevision: 0 },
      ADMIN,
      deps
    );
    assert.equal(result.errorCode, "search_timeout");
  }
  await assert.rejects(
    testSearchChannel("deepseek", { expectedRevision: 0 }, ADMIN, deps),
    SearchSettingsRateLimitedError
  );
  assert.equal(externalCalls(harness), SEARCH_DIAGNOSTICS_PER_MINUTE);
});

test("settings HTTP boundary denies before any dependency, validates input and reports conflicts and failures safely", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "search-settings-route-"));
  const state = {
    admin: false,
    calls: [] as string[],
    conflict: false,
    fail: false,
    invalid: false,
  };
  const scope = globalThis as typeof globalThis & {
    searchSettingsTestState?: typeof state;
  };
  scope.searchSettingsTestState = state;
  try {
    const outfile = path.join(dir, "route.mjs");
    await build({
      bundle: true,
      entryPoints: ["app/(admin)/api/admin/search-settings/route.ts"],
      format: "esm",
      outfile,
      platform: "node",
      plugins: [
        {
          name: "search-settings-fixtures",
          setup(builder) {
            builder.onResolve(
              {
                filter:
                  /^@\/lib\/(admin\/(access|search-settings)|errors|search\/policy)$/,
              },
              (args) => ({ namespace: "fixture", path: args.path })
            );
            builder.onLoad({ filter: /.*/, namespace: "fixture" }, (args) => {
              let contents = "";
              if (args.path.endsWith("/access")) {
                contents =
                  "export async function requireAdminRole() { return globalThis.searchSettingsTestState.admin ? {userId:'trusted-admin'} : null; }";
              } else if (args.path.endsWith("/errors")) {
                contents =
                  "export class ChatbotError { toResponse(){return Response.json({error:'unauthorized'}, {status:401});} }";
              } else if (args.path.endsWith("/search/policy")) {
                contents = "export const SEARCH_RUN_LIMITS = {};";
              } else {
                contents = `
                  const state = () => globalThis.searchSettingsTestState;
                  export class SearchSettingsValidationError extends Error { issues = [{ code: "primary_unavailable" }]; }
                  export class SearchChannelNotFoundError extends Error {}
                  export class SearchSettingsRateLimitedError extends Error {}
                  export function isSearchSettingsConflict(error) { return error?.name === "Conflict"; }
                  function fail() { if (state().conflict) { const error = new Error("credential-secret"); error.name = "Conflict"; throw error; }
                    if (state().invalid) throw new SearchSettingsValidationError();
                    if (state().fail) throw Error("credential-secret"); }
                  export async function getSearchSettingsView() { state().calls.push("view"); fail(); return { revision: 4, status: "ready" }; }
                  export async function saveSearchSettings(body, userId) { state().calls.push("save:" + body.expectedRevision + ":" + userId); fail(); return { revision: body.expectedRevision + 1, status: "ready" }; }
                  export async function testSearchChannel(channelId, input, userId) { state().calls.push("test:" + channelId + ":" + input.expectedRevision + ":" + userId); fail();
                    if (state().rateLimited) throw new SearchSettingsRateLimitedError();
                    if (state().notFound) throw new SearchChannelNotFoundError();
                    return { applied: true, channelRevision: input.expectedRevision, durationMs: 3, errorCode: null, provider: channelId, status: "passed" }; }
                `;
              }
              return { contents, loader: "js" };
            });
          },
        },
      ],
    });
    const { GET, PATCH } = await import(outfile);
    const sendPatch = (body: string) =>
      PATCH(
        new Request("http://localhost/api/admin/search-settings", {
          body,
          method: "PATCH",
        })
      );
    const valid = JSON.stringify({
      channels: [
        {
          credential: { action: "keep" },
          credentialRef: null,
          credentialSource: "dedicated",
          enabled: true,
          id: DEEPSEEK,
          publicConfig: {},
        },
      ],
      expectedRevision: 4,
      settings: {
        enabled: true,
        primaryChannelId: DEEPSEEK,
      },
    });

    // Authorization comes first: nothing is read or written for a stranger.
    assert.equal((await GET()).status, 401);
    assert.equal((await sendPatch(valid)).status, 401);
    assert.deepEqual(state.calls, []);

    state.admin = true;
    for (const body of [
      "{",
      "null",
      "{}",
      JSON.stringify({ ...JSON.parse(valid), userId: "forged" }),
      // A service is an installation UUID, never the name of a provider.
      JSON.stringify({
        ...JSON.parse(valid),
        settings: { enabled: true, primaryChannelId: "deepseek" },
      }),
    ]) {
      const response = await sendPatch(body);
      assert.equal(response.status, 400, body);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), {
        error: "search-settings:invalid-input",
      });
    }
    assert.deepEqual(state.calls, []);

    const saved = await sendPatch(valid);
    assert.equal(saved.status, 200);
    assert.equal(saved.headers.get("cache-control"), "no-store");
    assert.deepEqual(await saved.json(), { revision: 5, status: "ready" });
    assert.deepEqual(state.calls, ["save:4:trusted-admin"]);

    const loaded = await GET();
    assert.equal(loaded.status, 200);
    assert.equal(loaded.headers.get("cache-control"), "no-store");
    assert.deepEqual(state.calls.at(-1), "view");

    state.conflict = true;
    const conflict = await sendPatch(valid);
    assert.equal(conflict.status, 409);
    assert.deepEqual(await conflict.json(), {
      error: "search-settings:revision-conflict",
    });

    state.conflict = false;
    state.invalid = true;
    const rejected = await sendPatch(valid);
    assert.equal(rejected.status, 400);
    assert.deepEqual(await rejected.json(), {
      error: "search-settings:invalid-policy",
      issues: [{ code: "primary_unavailable" }],
    });

    state.invalid = false;
    state.fail = true;
    for (const failure of [await GET(), await sendPatch(valid)]) {
      assert.equal(failure.status, 503);
      assert.equal((await failure.text()).includes("credential-secret"), false);
    }
  } finally {
    scope.searchSettingsTestState = undefined;
    await rm(dir, { force: true, recursive: true });
  }
});

test("the diagnostic endpoint maps every outcome to its own status and leaks no cause", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "search-settings-test-route-"));
  const state = {
    admin: false,
    calls: [] as string[],
    conflict: false,
    fail: false,
    notFound: false,
    rateLimited: false,
  };
  const scope = globalThis as typeof globalThis & {
    searchSettingsTestState?: typeof state;
  };
  scope.searchSettingsTestState = state;
  try {
    const outfile = path.join(dir, "route.mjs");
    await build({
      bundle: true,
      entryPoints: [
        "app/(admin)/api/admin/search-settings/channels/[id]/test/route.ts",
      ],
      format: "esm",
      outfile,
      platform: "node",
      plugins: [
        {
          name: "search-settings-fixtures",
          setup(builder) {
            builder.onResolve(
              {
                filter:
                  /^@\/lib\/(admin\/(access|search-settings)|errors|search\/policy)$/,
              },
              (args) => ({ namespace: "fixture", path: args.path })
            );
            builder.onLoad({ filter: /.*/, namespace: "fixture" }, (args) => {
              let contents = "";
              if (args.path.endsWith("/access")) {
                contents =
                  "export async function requireAdminRole() { return globalThis.searchSettingsTestState.admin ? {userId:'trusted-admin'} : null; }";
              } else if (args.path.endsWith("/errors")) {
                contents =
                  "export class ChatbotError { toResponse(){return Response.json({error:'unauthorized'}, {status:401});} }";
              } else if (args.path.endsWith("/search/policy")) {
                contents = "export const SEARCH_RUN_LIMITS = {};";
              } else {
                contents = `
                  const state = () => globalThis.searchSettingsTestState;
                  export class SearchChannelNotFoundError extends Error {}
                  export class SearchSettingsRateLimitedError extends Error {}
                  export function isSearchSettingsConflict(error) { return error?.name === "Conflict"; }
                  export async function testSearchChannel(channelId, input, userId) {
                    state().calls.push("test:" + channelId + ":" + input.expectedRevision + ":" + userId);
                    if (state().conflict) { const error = new Error("credential-secret"); error.name = "Conflict"; throw error; }
                    if (state().fail) throw Error("credential-secret");
                    if (state().rateLimited) throw new SearchSettingsRateLimitedError();
                    if (state().notFound) throw new SearchChannelNotFoundError();
                    return { applied: true, channelRevision: input.expectedRevision, durationMs: 3, errorCode: null, provider: channelId, status: "passed" };
                  }
                `;
              }
              return { contents, loader: "js" };
            });
          },
        },
      ],
    });
    const { POST } = await import(outfile);
    const post = (id: string, body: string) =>
      POST(
        new Request(
          `http://localhost/api/admin/search-settings/channels/${id}/test`,
          { body, method: "POST" }
        ),
        {
          params: Promise.resolve({ id }),
        }
      );

    assert.equal((await post(DEEPSEEK, '{"expectedRevision":2}')).status, 401);
    assert.deepEqual(state.calls, []);

    state.admin = true;
    for (const [id, body] of [
      ["INVALID", '{"expectedRevision":2}'],
      // The provider name is not the id of an installation.
      ["deepseek", '{"expectedRevision":2}'],
      [DEEPSEEK, "{"],
      [DEEPSEEK, "{}"],
      [DEEPSEEK, '{"expectedRevision":"2"}'],
      // The channel comes from the path; the body cannot name another one.
      [DEEPSEEK, '{"expectedRevision":2,"channelId":"tavily"}'],
    ]) {
      const response = await post(id, body);
      assert.equal(response.status, 400, `${id} ${body}`);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), {
        error: "search-settings:invalid-input",
      });
    }
    assert.deepEqual(state.calls, []);

    const passed = await post(BRAVE, '{"expectedRevision":2}');
    assert.equal(passed.status, 200);
    assert.equal(passed.headers.get("cache-control"), "no-store");
    assert.deepEqual(await passed.json(), {
      applied: true,
      channelRevision: 2,
      durationMs: 3,
      errorCode: null,
      provider: BRAVE,
      status: "passed",
    });
    assert.deepEqual(state.calls, [`test:${BRAVE}:2:trusted-admin`]);

    const outcomes: [
      "conflict" | "fail" | "notFound" | "rateLimited",
      number,
      string,
    ][] = [
      ["conflict", 409, "search-settings:revision-conflict"],
      ["rateLimited", 429, "search-settings:rate-limited"],
      ["notFound", 404, "search-settings:channel-not-found"],
      ["fail", 503, "search-settings:unavailable"],
    ];
    for (const [flag, status, error] of outcomes) {
      state[flag] = true;
      const response = await post(DEEPSEEK, '{"expectedRevision":2}');
      state[flag] = false;
      assert.equal(response.status, status, flag);
      const text = await response.text();
      assert.equal(text.includes("credential-secret"), false, flag);
      assert.deepEqual(JSON.parse(text), { error }, flag);
    }
  } finally {
    scope.searchSettingsTestState = undefined;
    await rm(dir, { force: true, recursive: true });
  }
});

test("installed Pi search goes through settings, diagnostics and the gateway until uninstall", async () => {
  const { deps, harness } = adminHarness({
    policy: { channels: [], settings: null },
  });
  const { accessReady, adapterFor } = productionSearchDeps();
  const webSearch = readWebSearchManifest(
    bundledPiPackages.find((entry) => entry.name === "pi-search-searchapi")
  );
  assert.ok(webSearch);
  const pkg = {
    id: "00000000-0000-4000-8000-000000000001",
    resourceSummary: {
      extensions: 0,
      prompts: 0,
      skills: 0,
      themes: 0,
      webSearch,
    },
  };
  let packages = [pkg];
  const calls: Request[] = [];
  deps.loadServices = async () =>
    installedSearchServices(packages, async (input, init) => {
      calls.push(new Request(input, init));
      return Response.json({
        organic_results: [
          { link: "http://localhost/", title: "local" },
          { link: "https://pi.dev/", snippet: "docs", title: "Pi" },
          { link: "https://pi.dev/", title: "duplicate" },
        ],
      });
    });
  deps.accessReady = accessReady;
  deps.adapterFor = adapterFor;
  const view = searchSettingsViewSchema.parse(
    await getSearchSettingsView(deps)
  );
  const provider = view.channels.find((row) => row.name === webSearch.name);
  assert.ok(provider);
  const { id } = provider;
  assert.equal(provider.modelCredential, false);
  assert.equal(
    JSON.stringify(view).includes(webSearch.request.endpoint),
    false
  );
  const change = searchSettingsPatchSchema.parse(
    patch({
      channels: [
        channelPatch({ credential: { action: "replace", apiKey: SECRET }, id }),
      ],
      settings: { enabled: true, primaryChannelId: id },
    })
  );
  const saved = await saveSearchSettings(change, ADMIN, deps);
  assert.equal(saved.status, "ready");
  assert.equal(calls.length, 0);
  assert.equal((await loadSearchCapability(deps)).capable, true);
  assert.equal(
    (await testSearchChannel(id, { expectedRevision: 1 }, ADMIN, deps)).status,
    "passed"
  );
  const execute = createSearchGateway({
    authorize: async () => undefined,
    deps,
    lane: "sandbox",
    runId: "pi-search",
    userId: ADMIN,
  });
  const response = await execute({ query: "a & b", recency: "day" });
  assert.equal(response.recency, "unsupported");
  assert.deepEqual(response.results, [
    { publishedAt: null, snippet: "docs", title: "Pi", url: "https://pi.dev/" },
  ]);
  assert.equal(calls[1].headers.get("authorization"), `Bearer key-${id}`);
  assert.equal(new URL(calls[1].url).searchParams.get("q"), "a & b");
  assert.equal(new URL(calls[1].url).searchParams.get("engine"), "google");
  assert.equal(harness.records[0].channelId, id);
  packages = [];
  assert.equal((await loadSearchCapability(deps)).capable, false);
  const removed = await getSearchSettingsView(deps);
  assert.equal(removed.status, "needs_attention");
  assert.equal(removed.policy?.primaryChannelId, null);
  await assert.rejects(execute({ query: "test" }), {
    code: "search_unconfigured",
  });
  await assert.rejects(
    testSearchChannel(id, { expectedRevision: 1 }, ADMIN, deps),
    SearchChannelNotFoundError
  );
  await assert.rejects(
    saveSearchSettings({ ...change, expectedRevision: 1 }, ADMIN, deps),
    SearchSettingsValidationError
  );
  packages = [{ ...pkg, id: "00000000-0000-4000-8000-000000000002" }];
  const replacement = (await getSearchSettingsView(deps)).channels.find(
    (row) => row.name === webSearch.name
  );
  assert.ok(replacement);
  assert.notEqual(replacement.id, id);
  assert.equal(replacement.credential.status, "missing");
  assert.equal(calls.length, 2);
});
