import { lookup } from "node:dns";
import { request } from "node:https";
import { BlockList, isIPv4 } from "node:net";
import { Readable } from "node:stream";
import type { WebSearchManifest } from "@/lib/pi-packages/web-search";
import { SearchError } from "../errors";
import { publicSourceUrl, type SearchResult } from "../protocol";
import { postJson } from "./http";
import type { SearchAdapter } from "./types";

// Addresses the search transport never connects to: this host, RFC 1918 and
// carrier-grade NAT space, link-local (cloud metadata), reserved and
// documentation ranges. 198.18.0.0/15 is deliberately absent: proxies in TUN
// "fake-ip" mode (Clash, Surge, sing-box, Cloudflare WARP) answer every lookup
// from it and map the address back to the hostname, while no real service is
// reachable there on an ordinary network.
const excluded = new BlockList();
for (const [ip, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) {
  excluded.addSubnet(ip, bits);
}

/**
 * True when an address is one the search transport must not connect to. The
 * transport only resolves IPv4, so an answer of any other shape is refused too.
 */
export function isNonPublicAddress(address: string): boolean {
  return !isIPv4(address) || excluded.check(address);
}

// Only connect to the vetted IPv4 address. Keep the original host for TLS and never follow redirects.
const publicFetch: typeof fetch = (input, init) =>
  new Promise((resolve, reject) => {
    const req = request(
      String(input),
      {
        agent: false,
        family: 4,
        headers: Object.fromEntries(new Headers(init?.headers)),
        lookup(host, _options, done) {
          lookup(host, { family: 4 }, (err, address) => {
            if (err || isNonPublicAddress(address)) {
              // Already classified, and unlike a DNS error it cannot name an internal address.
              done(err ?? new SearchError("search_endpoint_blocked"), "", 4);
              return;
            }
            done(null, address, 4);
          });
        },
        method: init?.method,
        signal: init?.signal ?? undefined,
      },
      (response) => {
        if (response.statusCode !== 200) {
          response.destroy();
          resolve(
            new Response(null, {
              status:
                response.statusCode &&
                response.statusCode >= 400 &&
                response.statusCode <= 599
                  ? response.statusCode
                  : 502,
            })
          );
          return;
        }
        resolve(
          new Response(Readable.toWeb(response) as ReadableStream<Uint8Array>, {
            headers: { "content-type": response.headers["content-type"] ?? "" },
          })
        );
      }
    );
    req.on("error", reject);
    req.end(init?.body);
  });

export function packageSearchAdapter(
  manifest: WebSearchManifest,
  fetchImpl = publicFetch
): SearchAdapter {
  const { request: r, response: m } = manifest;
  const recencyMode =
    r.recency?.kind === "query-date"
      ? "approximate"
      : r.recency
        ? "strict"
        : "unsupported";
  return {
    capabilities: {
      expandsBracketedQuery: false,
      hasPublishedDates: Boolean(m.date),
      internalRetry: "none",
      maxExternalRequests: 1,
      maxQueryLength: r.maxQueryLength,
      recency: recencyMode,
      timeoutMs: 12_000,
    },
    async search({ query, limit, apiKey, signal, recency }) {
      const params: Record<string, unknown> = {
        ...r.fixed,
        [r.query]: query,
        ...(r.limit ? { [r.limit]: limit } : {}),
        ...(r.originalQuery ? { [r.originalQuery]: query } : {}),
      };
      if (recency && r.recency) {
        const rule = r.recency;
        const after = new Date(
          Date.now() -
            { day: 1, month: 30, week: 7, year: 365 }[recency] * 86_400_000
        ).toISOString();
        if (rule.kind === "enum") {
          params[rule.field] = rule.values[recency];
        } else if (rule.kind === "iso-date") {
          params[rule.field] = after;
        } else {
          params[r.query] = `${query} after:${after.slice(0, 10)}`;
        }
      }
      if ([...String(params[r.query])].length > r.maxQueryLength) {
        throw new SearchError("search_query_too_long", {
          limit: r.maxQueryLength,
        });
      }
      const endpoint = new URL(r.endpoint);
      if (r.method === "GET") {
        for (const [key, value] of Object.entries(params)) {
          endpoint.searchParams.set(
            key,
            typeof value === "object" ? JSON.stringify(value) : String(value)
          );
        }
      }
      const data = await postJson(
        {
          body: params,
          headers:
            r.auth === "bearer"
              ? { Authorization: `Bearer ${apiKey}` }
              : { [r.auth]: apiKey },
          method: r.method,
          signal,
          url: endpoint.href,
        },
        fetchImpl
      );
      let rows: unknown = data;
      for (const field of m.items) {
        rows =
          rows && typeof rows === "object" && Object.hasOwn(rows, field)
            ? (rows as Record<string, unknown>)[field]
            : undefined;
      }
      if (!Array.isArray(rows)) {
        throw new SearchError("provider_unavailable");
      }
      const results: SearchResult[] = [];
      const seen = new Set<string>();
      for (const value of rows.slice(0, 32)) {
        if (!value || typeof value !== "object") {
          continue;
        }
        const row = value as Record<string, unknown>;
        const url = publicSourceUrl(row[m.url]);
        const title = row[m.title];
        if (
          !url ||
          seen.has(url) ||
          typeof title !== "string" ||
          !title.trim()
        ) {
          continue;
        }
        const candidates = m.snippet
          .map((key) => row[key])
          .map((v) =>
            Array.isArray(v)
              ? v
                  .filter((x) => typeof x === "string")
                  .slice(0, 5)
                  .join(" ")
              : v
          );
        const snippet = candidates.find(
          (v) => typeof v === "string" && v.trim()
        );
        const date = m.date ? row[m.date] : null;
        results.push({
          publishedAt:
            typeof date === "string" && Number.isFinite(Date.parse(date))
              ? date.slice(0, 80)
              : null,
          snippet: typeof snippet === "string" ? snippet.slice(0, 1200) : "",
          title: title.slice(0, 250),
          url,
        });
        seen.add(url);
        if (results.length >= limit) {
          break;
        }
      }
      if (rows.length && !results.length) {
        throw new SearchError("provider_unavailable");
      }
      return {
        externalRequests: 1,
        provider: manifest.name,
        recency: recency ? recencyMode : "none",
        results,
      };
    },
  };
}
