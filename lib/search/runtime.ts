import "server-only";

import { listPiPackages } from "@/lib/db/pi-package-queries";
import {
  loadSearchPolicySnapshot,
  recordSearchCalls,
} from "@/lib/db/search-settings-queries";
import { resolveSearchCredential } from "./credentials";
import {
  createSearchGateway,
  type SearchExecutor,
  type SearchGatewayDeps,
} from "./gateway";
import { installedSearchServices } from "./installed-services";
import type { SearchLane } from "./policy";
import { isSearchService } from "./registry";

export function productionSearchDeps(): SearchGatewayDeps {
  return {
    accessReady: async (channel, services) =>
      isSearchService(channel.id, services),
    adapterFor: (channel, _credential, services = {}) =>
      isSearchService(channel.id, services)
        ? services[channel.id].adapter
        : null,
    loadPluginRefs: async () => [],
    loadPolicy: loadSearchPolicySnapshot,
    loadServices: async () => installedSearchServices(await listPiPackages()),
    now: Date.now,
    record: recordSearchCalls,
    resolveCredential: resolveSearchCredential,
  };
}

/** Gateway of one run; `runId` must be the real run id, never a stand-in. */
export function createManagedSearchGateway(options: {
  authorize: () => Promise<void>;
  lane: SearchLane;
  runId: string;
  userId: string;
}): SearchExecutor {
  return createSearchGateway({
    ...options,
    deps: productionSearchDeps(),
  });
}
