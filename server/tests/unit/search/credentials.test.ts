import assert from "node:assert/strict";
import test from "node:test";
import { encryptPluginCredentials } from "../../../lib/model-plugins/credentials";
import {
  resolveSearchCredential,
  searchCredentialStatus,
} from "../../../lib/search/credentials";
import { searchChannel } from "../../support/search-fixtures";

process.env.AUTH_SECRET ??= "test-search-credential-secret-0123456789";

const SECRET = "sk-search-secret-value";

function sealed(value: Record<string, unknown> = { apiKey: SECRET }) {
  return encryptPluginCredentials(value);
}

test("a dedicated credential is decrypted on every call and versioned by the channel", () => {
  assert.equal(
    resolveSearchCredential(searchChannel({ encryptedCredentials: null })),
    null,
    "missing"
  );
  assert.equal(
    resolveSearchCredential(
      searchChannel({ encryptedCredentials: sealed({ apiKey: "   " }) })
    ),
    null,
    "blank keys are not credentials"
  );
  assert.equal(
    resolveSearchCredential(
      searchChannel({ encryptedCredentials: "v0.corrupt" })
    ),
    null,
    "undecryptable"
  );
  const channel = searchChannel({
    credentialVersion: 4,
    encryptedCredentials: sealed(),
  });
  assert.deepEqual(resolveSearchCredential(channel), {
    apiKey: SECRET,
    version: 4,
  });
  // Rotation is visible to the next call: nothing is cached.
  const rotated = { ...channel, credentialVersion: 5 };
  assert.deepEqual(resolveSearchCredential(rotated), {
    apiKey: SECRET,
    version: 5,
  });
});

test("the credential status tells a missing, configured and undecryptable key apart", () => {
  assert.equal(
    searchCredentialStatus(searchChannel({ encryptedCredentials: null })),
    "missing"
  );
  assert.equal(
    searchCredentialStatus(
      searchChannel({ encryptedCredentials: sealed({ apiKey: "" }) })
    ),
    "missing"
  );
  assert.equal(
    searchCredentialStatus(searchChannel({ encryptedCredentials: sealed() })),
    "configured"
  );
  assert.equal(
    searchCredentialStatus(
      searchChannel({ encryptedCredentials: "v0.corrupt" })
    ),
    "undecryptable"
  );
});
