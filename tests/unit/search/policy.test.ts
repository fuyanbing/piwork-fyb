import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateSearchCapability,
  hasCompleteStaticConfig,
  validateSearchPolicyDraft,
  validSearchChannel,
} from "../../../lib/search/policy";
import { searchChannel, searchSettings } from "../../support/search-fixtures";

const registry = {
  installed: {
    adapter: {} as import("@/lib/search/adapters/types").SearchAdapter,
    name: "Installed",
    registrationUrl: "https://pi.dev",
  },
};
test("only installed services pass static policy", () => {
  assert.equal(
    hasCompleteStaticConfig(searchChannel({ id: "installed" }), registry),
    true
  );
  assert.equal(
    hasCompleteStaticConfig(searchChannel({ id: "deepseek" }), registry),
    false
  );
  assert.deepEqual(
    evaluateSearchCapability(
      searchSettings({ primaryChannelId: "installed" }),
      { installed: validSearchChannel() }
    ),
    { capable: true, channel: "installed" }
  );
  assert.deepEqual(evaluateSearchCapability(null, {}), {
    capable: false,
    reason: "disabled",
  });
});
test("an enabled policy needs a usable selected channel", () => {
  const channel = searchChannel({ id: "installed" });
  assert.equal(
    validateSearchPolicyDraft({
      channels: [channel],
      settings: { enabled: true, primaryChannelId: "installed" },
      states: {},
    })[0].code,
    "primary_unavailable"
  );
  assert.equal(
    validateSearchPolicyDraft({
      channels: [searchChannel({ enabled: false, id: "installed" })],
      settings: { enabled: true, primaryChannelId: "installed" },
      states: {},
    })[0].code,
    "channel_in_use"
  );
  assert.deepEqual(
    validateSearchPolicyDraft({
      channels: [channel],
      settings: { enabled: true, primaryChannelId: "installed" },
      states: { installed: validSearchChannel() },
    }),
    []
  );
  // While search is off the selection is not checked.
  assert.deepEqual(
    validateSearchPolicyDraft({
      channels: [channel],
      settings: { enabled: false, primaryChannelId: "installed" },
      states: {},
    }),
    []
  );
});
