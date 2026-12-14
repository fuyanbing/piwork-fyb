import type { SearchAdapter } from "./adapters/types";
export type SearchRegistry = Record<
  string,
  {
    name: string;
    piPackage?: { id: string; host: string };
    registrationUrl: string;
    modelCredential: boolean;
    adapter: SearchAdapter;
  }
>;
export type ServiceLoader = { loadServices?: () => Promise<SearchRegistry> };
export async function searchServices(deps: ServiceLoader, _ids?: string[]) {
  return deps.loadServices ? await deps.loadServices() : {};
}

export function isSearchService(
  id: unknown,
  services: SearchRegistry = {}
): id is string {
  return typeof id === "string" && Object.hasOwn(services, id);
}
