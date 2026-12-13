import "server-only";

import type {
  ModelProviderPluginRecord,
  SearchChannelRecord,
} from "@/lib/db/schema";
import { decryptPluginCredentials } from "@/lib/model-plugins/credentials";

/**
 * Channel credential resolution. Policy and credentials are never cached
 * (design doc §5.5): every call reads the row and decrypts, so a rotated key
 * is used by the next call. Resolved keys are returned to the gateway only;
 * they never reach tool results, call records or logs.
 */

export type SearchCredential = {
  apiKey: string;
  /** Changes whenever the underlying secret changes. */
  version: number;
};

export type SearchCredentialStatus =
  | "configured"
  | "missing"
  | "reference_invalid"
  | "undecryptable";

function nonEmpty(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function dedicatedApiKey(channel: SearchChannelRecord): {
  apiKey: string | null;
  decryptable: boolean;
} {
  if (channel.encryptedCredentials === null) {
    return { apiKey: null, decryptable: true };
  }
  try {
    return {
      apiKey: nonEmpty(
        decryptPluginCredentials(channel.encryptedCredentials).apiKey
      ),
      decryptable: true,
    };
  } catch {
    return { apiKey: null, decryptable: false };
  }
}

export function resolveSearchCredential(
  channel: SearchChannelRecord,
  _plugin?: ModelProviderPluginRecord
): SearchCredential | null {
  if (
    channel.credentialSource !== "dedicated" ||
    channel.credentialRef !== null
  ) {
    return null;
  }
  const { apiKey } = dedicatedApiKey(channel);
  return apiKey ? { apiKey, version: channel.credentialVersion } : null;
}
export function searchCredentialStatus(
  channel: SearchChannelRecord,
  _plugin?: ModelProviderPluginRecord
): SearchCredentialStatus {
  if (
    channel.credentialSource !== "dedicated" ||
    channel.credentialRef !== null
  ) {
    return "missing";
  }
  const value = dedicatedApiKey(channel);
  return value.decryptable
    ? value.apiKey
      ? "configured"
      : "missing"
    : "undecryptable";
}
