/**
 * Package records of the isolated search UI contract. A search service is
 * identified by the UUID of its package record.
 */

export const SEARCHAPI = "10000000-0000-4000-8000-000000000001";
export const TAVILY = "10000000-0000-4000-8000-000000000002";

/** A service that ships with piwork: listed from the start, never removable. */
export const SEARCHAPI_PACKAGE = {
  id: SEARCHAPI,
  installedSkills: [],
  name: "pi-search-searchapi",
  resourceSummary: {
    extensions: 0,
    prompts: 0,
    skills: 0,
    themes: 0,
    webSearch: { name: "Google (SearchApi)" },
  },
  source: "bundled:pi-search-searchapi",
  system: true,
  version: "1.0.0",
};

/** A service added from an uploaded plugin. */
export const TAVILY_PACKAGE = {
  ...SEARCHAPI_PACKAGE,
  id: TAVILY,
  name: "pi-search-tavily",
  resourceSummary: {
    ...SEARCHAPI_PACKAGE.resourceSummary,
    webSearch: { name: "Tavily" },
  },
  source: "upload:pi-search-tavily@1.0.0",
  system: false,
};
