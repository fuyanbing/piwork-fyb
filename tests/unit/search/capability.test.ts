// biome-ignore-all lint/suspicious/useAwait: Test doubles implement the gateway's async contracts without awaiting.
import assert from "node:assert/strict";
import test from "node:test";
import {
  getSearchCapability,
  loadSearchCapability,
} from "../../../lib/search/capability";
import {
  createSearchHarness,
  searchChannel,
  searchSettings,
} from "../../support/search-fixtures";

test("the capability view summarizes the policy the way the admin page describes it", async () => {
  const harness = createSearchHarness({
    policy: { channels: [searchChannel()], settings: null },
  });
  assert.deepEqual(await loadSearchCapability(harness.deps), {
    capable: false,
    // Channel validity is a local fact; it is reported even while switched off.
    channels: { deepseek: { reason: null, valid: true } },
    policy: harness.policy,
    status: "disabled",
  });

  harness.policy = {
    channels: [searchChannel()],
    settings: searchSettings({ enabled: false }),
  };
  assert.equal((await loadSearchCapability(harness.deps)).status, "disabled");

  harness.policy = {
    channels: [
      searchChannel({ enabled: false }),
      searchChannel({ id: "tavily" }),
    ],
    settings: searchSettings({
    }),
  };
  harness.credentials.add("tavily");
  const legacy = await loadSearchCapability(harness.deps);
  assert.equal(legacy.capable, false);
  assert.equal(
    legacy.status,
    "unconfigured",
    "an old backup does not make the feature available"
  );
  assert.deepEqual(legacy.channels, {
    deepseek: { reason: "channel_disabled", valid: false },
    tavily: { reason: null, valid: true },
  });

  harness.policy = {
    channels: [searchChannel({ enabled: false })],
    settings: searchSettings(),
  };
  const unconfigured = await loadSearchCapability(harness.deps);
  assert.equal(unconfigured.capable, false);
  assert.equal(unconfigured.status, "unconfigured");

  harness.policy = { channels: [searchChannel()], settings: searchSettings() };
  const ready = await loadSearchCapability(harness.deps);
  assert.equal(ready.capable, true);
  assert.equal(ready.status, "ready");
  assert.equal(ready.policy?.settings?.revision, 3);
});

test("plugin access is part of being valid, and secrets never enter the view", async () => {
  const harness = createSearchHarness({
    policy: {
      channels: [
        searchChannel({
          id: "brave",
          publicConfig: { provider: "brave" },
        }),
      ],
      settings: searchSettings({ primaryChannelId: "brave" }),
    },
  });
  assert.equal((await loadSearchCapability(harness.deps)).status, "ready");
  harness.accessReady.clear();
  const missing = await loadSearchCapability(harness.deps);
  assert.equal(missing.capable, false);
  assert.equal(
    missing.channels["brave"]?.reason,
    "search_unconfigured"
  );
  assert.ok(
    !JSON.stringify(missing).includes("key-"),
    "resolved keys stay inside the resolver"
  );
});

test("credentials are not decrypted for a channel that is already unusable", async () => {
  const harness = createSearchHarness({
    policy: {
      channels: [
        searchChannel({ enabled: false }),
        searchChannel({ credentialSource: "model-plugin", id: "tavily" }),
      ],
      settings: searchSettings(),
    },
  });
  const resolved: string[] = [];
  harness.deps.resolveCredential = (channel) => {
    resolved.push(channel.id);
    return { apiKey: "key", version: 1 };
  };
  const view = await loadSearchCapability(harness.deps);
  assert.equal(
    view.capable,
    false,
    "a disabled selected service makes search unavailable"
  );
  assert.deepEqual(
    resolved,
    [],
    "only channels that can serve need their credential"
  );

  harness.policy = {
    channels: [searchChannel(), searchChannel({ id: "tavily" })],
    settings: searchSettings(),
  };
  await loadSearchCapability(harness.deps);
  assert.deepEqual(resolved, ["deepseek", "tavily"]);
});

test("a policy that cannot be read is reported as unavailable instead of throwing", async () => {
  const harness = createSearchHarness();
  harness.deps.loadPolicy = async () => {
    throw new Error("database down");
  };
  await assert.rejects(loadSearchCapability(harness.deps), /database down/);
  assert.deepEqual(await getSearchCapability(harness.deps), {
    capable: false,
    channels: {},
    policy: null,
    status: "unavailable",
  });
});
