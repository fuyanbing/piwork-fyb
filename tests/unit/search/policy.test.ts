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
    modelCredential: false,
    name: "Installed",
    registrationUrl: "https://pi.dev",
  },
};
test("only installed services with dedicated credentials pass static policy", () => {
  assert.equal(
    hasCompleteStaticConfig(searchChannel({ id: "installed" }), registry),
    true
  );
  assert.equal(
    hasCompleteStaticConfig(searchChannel({ id: "deepseek" }), registry),
    false
  );
  assert.equal(
    hasCompleteStaticConfig(
      searchChannel({
        credentialRef: crypto.randomUUID(),
        credentialSource: "model-plugin",
        id: "installed",
      }),
      registry
    ),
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
  assert.equal(
    validateSearchPolicyDraft({
      channels: [
        searchChannel({ credentialSource: "model-plugin", id: "installed" }),
      ],
      credentialRefs: {},
      settings: { enabled: false, primaryChannelId: null },
      states: {},
    })[0].code,
    "credential_source_not_allowed"
  );
});
