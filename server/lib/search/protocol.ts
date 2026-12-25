import { z } from "zod";
import type { SearchAdapterType } from "@/lib/db/schema";

/** The one search tool every business session gets, whatever transport it runs on. */
export const WEB_SEARCH_TOOL = "platform_web_search";

/** A durable, display-only outcome of one search call. */
export type WebSearchData = {
  toolCallId: string;
  status: "completed" | "failed" | "empty";
  sourceCount: number;
};
export const SEARCH_RECENCY = ["day", "week", "month", "year"] as const;
export type SearchRecency = (typeof SEARCH_RECENCY)[number];

/** Platform bounds of one search; adapters may declare stricter limits. */
export const SEARCH_MAX_QUERY_LENGTH = 500;
export const SEARCH_MAX_RESULTS = 8;
export const SEARCH_DEFAULT_RESULTS = 5;

export const searchInputSchema = z
  .object({
    limit: z
      .number()
      .int()
      .min(1)
      .max(SEARCH_MAX_RESULTS)
      .default(SEARCH_DEFAULT_RESULTS),
    query: z.string().trim().min(1).max(SEARCH_MAX_QUERY_LENGTH),
    recency: z.enum(SEARCH_RECENCY).optional(),
  })
  .strict();
export type SearchInput = z.input<typeof searchInputSchema>;
export type SearchSource = {
  title: string;
  url: string;
  publishedAt: string | null;
  /** Bounded display snippet projected to the UI; never fed back to the model. */
  snippet: string;
};
export type SearchResult = SearchSource & { snippet: string };

/** Time-filter semantics applied to one call; reported to the model. */
export type AppliedRecency = "strict" | "approximate" | "unsupported" | "none";

export type SearchResponse = {
  hasPublishedDates?: boolean;
  /** Channel (adapter type) that served the call. */
  channel: SearchAdapterType;
  /** Provider that served the call, as far as the adapter can confirm it. */
  provider: string;
  recency: AppliedRecency;
  results: SearchResult[];
};

/** Rich source metadata carried by the `data-web-source` UI message part. */
export type WebSourceData = {
  publishedAt?: string;
  snippet?: string;
  sourceId: string;
  title: string;
  url: string;
};

/** Favicon fetch bound for a display-only public host, served by /api/favicon. */
export function publicFaviconHost(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return;
  }
  // Reuse the conservative display URL rules by wrapping the bare host.
  const href = publicSourceUrl(`https://${value.replace(/^\/+/, "")}`);
  if (!href) {
    return;
  }
  return new URL(href).hostname.toLowerCase();
}

/** Display-only URL validation. We never fetch these URLs on the host.
 * Conservative: IP literals, custom ports and local/special-use names are omitted.
 * This is NOT an SSRF-safe fetch implementation or DNS validation.
 */
export function publicSourceUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2048) {
    return;
  }
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      /^[\d.]+$/.test(host) ||
      host.includes(":") ||
      !host.includes(".") ||
      /(^|\.)(localhost|local|internal|lan|home|test|invalid|example|onion)$/.test(
        host
      ) ||
      host === "metadata.google.internal"
    ) {
      return;
    }
    return url.href;
  } catch {
    // Invalid URLs are omitted rather than surfaced as source links.
  }
}

/** Project only bounded source metadata from a successful platform search.
 * Results of any other tool are dropped: a third-party search tool never
 * turns into source cards.
 */
export function searchSources(
  toolName: string,
  result: unknown
): SearchSource[] {
  if (toolName !== WEB_SEARCH_TOOL || !result || typeof result !== "object") {
    return [];
  }
  const { details } = result as { details?: { sources?: unknown } };
  if (!Array.isArray(details?.sources)) {
    return [];
  }
  const seen = new Set<string>();
  return details.sources.slice(0, 8).flatMap((source: unknown) => {
    if (!source || typeof source !== "object") {
      return [];
    }
    const record = source as Record<string, unknown>;
    const url = publicSourceUrl(record.url);
    if (!url || seen.has(url) || typeof record.title !== "string") {
      return [];
    }
    seen.add(url);
    return [
      {
        publishedAt:
          typeof record.publishedAt === "string"
            ? record.publishedAt.slice(0, 80)
            : null,
        // Display-only excerpt for the sources panel; bounded like every field.
        snippet:
          typeof record.snippet === "string"
            ? record.snippet.slice(0, 300)
            : "",
        title: record.title.slice(0, 250),
        url,
      },
    ];
  });
}
