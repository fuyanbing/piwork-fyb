import "server-only";

import type { PiPackageRecord } from "@/lib/db/schema";
import { webSearchSchema } from "@/lib/pi-packages/web-search";
import { packageSearchAdapter } from "./adapters/package-http";
import type { SearchRegistry } from "./registry";

// Bind service selection and credentials to the Pi installation identity.
export function installedSearchServices(
  packages: Pick<PiPackageRecord, "id" | "resourceSummary">[],
  fetchImpl?: typeof fetch
): SearchRegistry {
  const services: SearchRegistry = {};
  for (const pkg of packages) {
    if (!pkg.resourceSummary.webSearch) {
      continue;
    }
    const parsed = webSearchSchema.safeParse(pkg.resourceSummary.webSearch);
    if (!parsed.success) {
      continue;
    }
    const manifest = parsed.data;
    services[pkg.id] = {
      adapter: packageSearchAdapter(manifest, fetchImpl),
      modelCredential: false,
      name: manifest.name,
      piPackage: {
        host: new URL(manifest.request.endpoint).hostname,
        id: pkg.id,
      },
      registrationUrl: manifest.registrationUrl,
    };
  }
  return services;
}
