// biome-ignore-all lint/suspicious/useAwait: Async transport doubles implement the fetch contract.
// biome-ignore-all lint/style/noNonNullAssertion: Every test package must provide its declared manifest.
import assert from "node:assert/strict";
import test from "node:test";
import { bundledPiPackages } from "@/lib/pi-packages/bundled";
import { readWebSearchManifest } from "@/lib/pi-packages/web-search";
import { packageSearchAdapter } from "@/lib/search/adapters/package-http";
import { SearchError } from "@/lib/search/errors";
import { installedSearchServices } from "@/lib/search/installed-services";

const cases: Record<string, unknown> = {
  brave: {
    web: {
      results: [{ description: "brave", title: "Pi", url: "https://pi.dev/" }],
    },
  },
  deepseek: {
    results: [
      {
        date: "2026-01-01",
        snippet: "fallback",
        summary: "",
        title: "Pi",
        url: "https://pi.dev/",
      },
    ],
  },
  exa: {
    results: [
      {
        highlights: ["first", "second"],
        publishedDate: "2026-01-01",
        title: "Pi",
        url: "https://pi.dev/",
      },
    ],
  },
  searchapi: {
    organic_results: [
      { link: "https://pi.dev/", snippet: "google", title: "Pi" },
    ],
  },
  tavily: {
    results: [
      {
        content: "tavily",
        published_date: "2026-01-01",
        title: "Pi",
        url: "https://pi.dev/",
      },
    ],
  },
};
for (const pkg of bundledPiPackages) {
  test(`${pkg.name} is installed independently and makes one correctly authenticated bounded request`, async () => {
    const m = readWebSearchManifest(pkg)!;
    const key = pkg.name.replace("pi-search-", "");
    let requests = 0;
    const adapter = packageSearchAdapter(m, async (input, init) => {
      requests += 1;
      assert.equal(init?.redirect, "error");
      const headers = new Headers(init?.headers);
      assert.equal(
        headers.get(
          m.request.auth === "bearer" ? "authorization" : m.request.auth
        ),
        m.request.auth === "bearer" ? "Bearer secret" : "secret"
      );
      const url = new URL(String(input));
      const params =
        m.request.method === "GET"
          ? Object.fromEntries(url.searchParams)
          : JSON.parse(String(init?.body));
      assert.ok(String(params[m.request.query]).startsWith("pi"));
      if (key === "deepseek") {
        assert.equal(params.ori_question, "pi");
        assert.match(params.query, / after:\d{4}-\d{2}-\d{2}$/);
      }
      if (key === "tavily") {
        assert.equal(params.time_range, "week");
        assert.equal(params.search_depth, "basic");
      }
      if (key === "brave") {
        assert.equal(params.freshness, "pw");
      }
      if (key === "exa") {
        assert.ok(Date.parse(params.startPublishedDate));
        assert.deepEqual(params.contents, { highlights: true });
      }
      return Response.json(cases[key]);
    });
    const result = await adapter.search({
      apiKey: "secret",
      limit: 1,
      query: "pi",
      recency: "week",
      signal: AbortSignal.timeout(1000),
    });
    assert.equal(requests, 1);
    assert.equal(result.results.length, 1);
    assert.equal(
      result.recency,
      key === "deepseek"
        ? "approximate"
        : key === "searchapi"
          ? "unsupported"
          : "strict"
    );
    if (key === "exa") {
      assert.equal(result.results[0].snippet, "first second");
    }
    if (key === "deepseek") {
      assert.equal(result.results[0].snippet, "fallback");
    }
    assert.equal(result.provider, m.name);
  });
}
test("there are no executable services until a package is installed", () => {
  assert.deepEqual(installedSearchServices([]), {});
  const id = crypto.randomUUID();
  const webSearch = readWebSearchManifest(bundledPiPackages[0])!;
  const services = installedSearchServices([
    {
      id,
      resourceSummary: {
        extensions: 0,
        prompts: 0,
        skills: 0,
        themes: 0,
        webSearch,
      },
    },
  ]);
  assert.deepEqual(Object.keys(services), [id]);
  assert.equal(services[id].piPackage?.id, id);
  assert.equal(
    services[id].piPackage?.host,
    new URL(webSearch.request.endpoint).hostname
  );
  assert.equal(services[id].registrationUrl, webSearch.registrationUrl);
});
test("provider errors never switch services and augmented query length is checked before transport", async () => {
  let calls = 0;
  const m = readWebSearchManifest(
    bundledPiPackages.find((p) => p.name === "pi-search-deepseek")
  )!;
  const a = packageSearchAdapter(m, async () => {
    calls += 1;
    return new Response(null, { status: 401 });
  });
  await assert.rejects(
    a.search({
      apiKey: "k",
      limit: 1,
      query: "x".repeat(125),
      recency: "day",
      signal: AbortSignal.timeout(1000),
    }),
    { code: "search_query_too_long" }
  );
  assert.equal(calls, 0);
  await assert.rejects(
    a.search({
      apiKey: "k",
      limit: 1,
      query: "pi",
      signal: AbortSignal.timeout(1000),
    }),
    (error: unknown) =>
      error instanceof SearchError && error.code === "provider_auth_rejected"
  );
  assert.equal(calls, 1);
});
