// biome-ignore-all lint/suspicious/useAwait: Test doubles implement the gateway's async contracts without awaiting.
// biome-ignore-all lint/performance/noAwaitInLoops: Every case is one logical call whose budgets and records must be observed in order.
import assert from "node:assert/strict";
import test from "node:test";
import type { SearchAdapterResult } from "../../../lib/search/adapters/types";
import {
  isSearchError,
  SEARCH_ERROR_CODES,
  SearchError,
} from "../../../lib/search/errors";
import {
  createSearchGateway,
  type SearchExecutor,
} from "../../../lib/search/gateway";
import {
  reserveSearchAdmission,
  resetSearchLimitsForTests,
} from "../../../lib/search/limits";
import {
  createSearchHarness,
  defaultAdapters,
  type FakeAdapter,
  fakeAdapter,
  type SearchHarness,
  searchChannel,
  searchSettings,
} from "../../support/search-fixtures";

const DEEPSEEK_EMPTY = {
  externalRequests: 1,
  provider: "deepseek",
  recency: "none" as const,
  results: [],
};
const TAVILY_EMPTY = { ...DEEPSEEK_EMPTY, provider: "tavily" };

function setup(
  options: {
    adapters?: Record<string, FakeAdapter>;
    policy?: SearchHarness["policy"];
  } = {}
) {
  resetSearchLimitsForTests();
  const harness = createSearchHarness({
    adapters: defaultAdapters(),
    ...options,
  });
  const scope = {
    lane: "sandbox" as const,
    runId: crypto.randomUUID(),
    userId: crypto.randomUUID(),
  };
  const state = { authorizations: 0, authorized: true };
  /** A gateway closure of the given run, as a bound tool would create. */
  const bind = (runId: string): SearchExecutor =>
    createSearchGateway({
      authorize: async () => {
        state.authorizations += 1;
        if (!state.authorized) {
          throw new Error("ownership");
        }
      },
      deps: harness.deps,
      ...scope,
      runId,
    });
  const gateway = () => bind(scope.runId);
  return { bind, gateway, harness, scope, state };
}

function withFallback(harness: SearchHarness, primaryValid = true) {
  harness.policy = {
    channels: [searchChannel(), searchChannel({ id: "tavily" })],
    settings: searchSettings({}),
  };
  harness.credentials.add("tavily");
  if (!primaryValid) {
    harness.credentials.delete("deepseek");
  }
}

function callsOf(harness: SearchHarness, id: string): number {
  return (harness.adapters.get(id) as FakeAdapter).calls.length;
}

/** Runs a call that must fail and returns its classified error. */
async function rejection(run: () => Promise<unknown>): Promise<SearchError> {
  try {
    await run();
  } catch (error) {
    assert.ok(error instanceof SearchError, String(error));
    return error;
  }
  throw new Error("expected the call to be rejected");
}

test("no policy, a disabled switch or a failed read stop the call before authorization and admission", async () => {
  const { gateway, harness, state } = setup();
  harness.policy = { channels: harness.policy.channels, settings: null };
  assert.equal(
    (await rejection(() => gateway()({ query: "news" }))).code,
    "search_disabled"
  );
  harness.policy = {
    channels: harness.policy.channels,
    settings: searchSettings({ enabled: false }),
  };
  assert.equal(
    (await rejection(() => gateway()({ query: "news" }))).code,
    "search_disabled"
  );
  harness.deps.loadPolicy = async () => {
    throw new Error("relation SearchSettings does not exist");
  };
  const failed = await rejection(() => gateway()({ query: "news" }));
  assert.equal(failed.code, "settings_unavailable");
  assert.doesNotMatch(failed.message, /relation|SearchSettings/);
  assert.equal(isSearchError(failed), true);

  assert.equal(callsOf(harness, "deepseek"), 0, "no provider is contacted");
  assert.equal(state.authorizations, 0);
  assert.deepEqual(harness.records, []);
});

test("authorization failures never reach an adapter or a fallback", async () => {
  const { gateway, harness, state } = setup();
  withFallback(harness);
  state.authorized = false;
  const error = await rejection(() => gateway()({ query: "news" }));
  assert.equal(error.code, "search_unauthorized");
  assert.doesNotMatch(error.message, /ownership/);
  assert.equal(callsOf(harness, "deepseek") + callsOf(harness, "tavily"), 0);
});

test("the primary serves, the model cannot pick a provider, and one metadata record is written", async () => {
  const { gateway, harness, scope } = setup();
  harness.adapters.set(
    "deepseek",
    fakeAdapter({
      externalRequests: 1,
      provider: "deepseek",
      recency: "approximate",
      results: [
        {
          publishedAt: null,
          snippet: "s",
          title: "t",
          url: "https://news.example.org/a",
        },
        {
          publishedAt: null,
          snippet: "s2",
          title: "t2",
          url: "https://news.example.org/b",
        },
      ],
    })
  );
  const result = await gateway()({ query: "  news  " }, undefined, {
    toolCallId: "call-1",
  });
  assert.equal(result.channel, "deepseek");
  assert.equal(result.provider, "deepseek");
  assert.equal(result.recency, "approximate");
  assert.deepEqual(
    result.results.map((item) => item.url),
    ["https://news.example.org/a", "https://news.example.org/b"]
  );
  const [request] = (harness.adapters.get("deepseek") as FakeAdapter).calls;
  // The identity, the credential and the provider come from the host policy.
  assert.equal(request?.apiKey, "key-deepseek");
  assert.equal(request?.limit, 5);
  assert.equal(request?.query, "news");
  assert.deepEqual(harness.records, [
    {
      actualProvider: "deepseek",
      attempt: 1,
      channelId: "deepseek",
      durationMs: 0,
      errorCode: null,
      externalRequests: 1,
      lane: "sandbox",
      policyRevision: 3,
      resultCount: 2,
      runId: scope.runId,
      status: "passed",
      toolCallId: "call-1",
    },
  ]);
});

test("a locally invalid selection never uses the saved legacy backup", async () => {
  const { gateway, harness } = setup();
  withFallback(harness, false);
  const error = await rejection(() => gateway()({ query: "news" }));
  assert.equal(error.code, "credential_unavailable");
  assert.equal(callsOf(harness, "deepseek"), 0);
  assert.equal(callsOf(harness, "tavily"), 0);
  assert.equal(harness.policyReads, 1);
  assert.deepEqual(harness.records, []);
});

test("when nothing can serve, the primary's reason is returned without admission or records", async () => {
  const { bind, gateway, harness } = setup();
  harness.policy = {
    channels: [
      searchChannel({ enabled: false }),
      searchChannel({ id: "tavily" }),
    ],
    settings: searchSettings(),
  };
  assert.equal(
    (await rejection(() => gateway()({ query: "news" }))).code,
    "channel_disabled"
  );
  harness.policy = {
    channels: [searchChannel({ enabled: false })],
    settings: searchSettings({}),
  };
  assert.equal(
    (await rejection(() => gateway()({ query: "news" }))).code,
    "channel_disabled",
    "an enabled but invalid fallback does not help"
  );
  harness.policy = {
    channels: [],
    settings: searchSettings({ primaryChannelId: null }),
  };
  assert.equal(
    (await rejection(() => gateway()({ query: "news" }))).code,
    "search_unconfigured"
  );
  harness.accessReady.delete("brave");
  harness.policy = {
    channels: [
      searchChannel({
        id: "brave",
        publicConfig: { provider: "brave" },
      }),
    ],
    settings: searchSettings({ primaryChannelId: "brave" }),
  };
  assert.equal(
    (await rejection(() => gateway()({ query: "news" }))).code,
    "search_unconfigured",
    "plugin access not ready is a configuration gap"
  );
  assert.equal(callsOf(harness, "brave"), 0);
  assert.deepEqual(harness.records, []);

  // None of the rejected calls consumed the user's per-minute budget: twenty
  // more calls fit, each on its own run budget.
  harness.policy = { channels: [searchChannel()], settings: searchSettings() };
  for (let call = 0; call < 20; call += 1) {
    await bind(crypto.randomUUID())({ query: "news" });
  }
  assert.equal(
    (await rejection(() => bind(crypto.randomUUID())({ query: "news" }))).code,
    "search_rate_limited"
  );
});

test("provider errors are reported once even with a legacy backup configured", async () => {
  for (const code of SEARCH_ERROR_CODES) {
    const { gateway, harness } = setup({
      adapters: {
        deepseek: fakeAdapter(new SearchError(code)),
        tavily: fakeAdapter(TAVILY_EMPTY),
      },
    });
    withFallback(harness);
    assert.equal(
      (await rejection(() => gateway()({ query: "news" }))).code,
      code
    );
    assert.equal(callsOf(harness, "deepseek"), 1);
    assert.equal(callsOf(harness, "tavily"), 0);
    assert.deepEqual(
      harness.records.map((record) => [
        record.attempt,
        record.channelId,
        record.errorCode,
      ]),
      [[1, "deepseek", code]]
    );
  }
});

test("an adapter's own errors are classified and their details are dropped", async () => {
  const { gateway, harness } = setup({
    adapters: {
      deepseek: fakeAdapter(async () => {
        throw new TypeError("fetch failed: ECONNREFUSED 10.0.0.5 key-deepseek");
      }),
    },
  });
  const error = await rejection(() => gateway()({ query: "news" }));
  assert.equal(error.code, "provider_unavailable");
  assert.equal(
    harness.records[0]?.externalRequests,
    1,
    "recorded as the declared bound"
  );
  assert.doesNotMatch(
    `${error.message} ${String(error.cause ?? "")} ${JSON.stringify(harness.records)}`,
    /10\.0\.0\.5|key-deepseek|ECONNREFUSED/
  );
  assert.deepEqual(error.params, {});
});

test("a blocked endpoint is reported as such and no external request is recorded", async () => {
  // The transport refuses the resolved address itself, before any socket is opened.
  const { gateway, harness } = setup({
    adapters: {
      deepseek: fakeAdapter(async () => {
        throw new SearchError("search_endpoint_blocked");
      }),
    },
  });
  const error = await rejection(() => gateway()({ query: "news" }));
  assert.equal(error.code, "search_endpoint_blocked");
  assert.equal(harness.records[0]?.errorCode, "search_endpoint_blocked");
  assert.equal(
    harness.records[0]?.externalRequests,
    0,
    "nothing was sent to the provider"
  );
  assert.equal(error.cause, undefined);
});

test("input errors are final: no request, no record, no fallback", async () => {
  const { gateway, harness } = setup();
  for (const input of [
    { query: " " },
    { limit: 9, query: "x" },
    { provider: "tavily", query: "x" },
    { query: "x", recency: "forever" },
    "x",
  ]) {
    harness.policyReads = 0;
    assert.equal(
      (await rejection(() => gateway()(input as never))).code,
      "search_invalid_input"
    );
    assert.equal(harness.policyReads, 0, "rejected before anything is read");
  }

  // Pi Web Access would expand an array-shaped query into many requests.
  const plugin = setup({
    policy: {
      channels: [
        searchChannel({
          id: "brave",
          publicConfig: { provider: "tavily" },
        }),
        searchChannel({ id: "tavily" }),
      ],
      settings: searchSettings({
        primaryChannelId: "brave",
      }),
    },
  });
  const bracketed = await rejection(() =>
    plugin.gateway()({ query: ' ["a", "b"] ' })
  );
  assert.equal(bracketed.code, "search_invalid_input");
  assert.equal(callsOf(plugin.harness, "brave"), 0);
  assert.equal(callsOf(plugin.harness, "tavily"), 0);
  assert.deepEqual(plugin.harness.records, []);

  // Beyond the adapter's declared limit, also before any request.
  const long = setup();
  withFallback(long.harness);
  const tooLong = await rejection(() =>
    long.gateway()({ query: "字".repeat(129) })
  );
  assert.equal(tooLong.code, "search_query_too_long");
  assert.deepEqual(tooLong.params, { limit: 128 });
  assert.match(tooLong.message, /128/);
  assert.equal(
    callsOf(long.harness, "deepseek") + callsOf(long.harness, "tavily"),
    0
  );
  assert.deepEqual(long.harness.records, []);
});

test("the run budget is shared by every closure of the run", async () => {
  const harness = createSearchHarness({ adapters: defaultAdapters() });
  resetSearchLimitsForTests();
  const runId = crypto.randomUUID();
  // Every call creates a new gateway closure, as a bound tool would.
  const run = (lane: "lightweight" | "in-process", id = runId) =>
    createSearchGateway({
      authorize: async () => undefined,
      deps: harness.deps,
      lane,
      runId: id,
      userId: crypto.randomUUID(),
    });
  for (let call = 0; call < 6; call += 1) {
    assert.equal(
      (await run("lightweight")({ query: "news" })).channel,
      "deepseek"
    );
  }
  const seventh = await rejection(() => run("lightweight")({ query: "news" }));
  assert.equal(seventh.code, "search_run_limit");
  assert.deepEqual(seventh.params, { limit: 6 });
  assert.equal(callsOf(harness, "deepseek"), 6);

  // A run of an execution shape gets the larger budget.
  const executionRun = crypto.randomUUID();
  for (let call = 0; call < 20; call += 1) {
    assert.equal(
      (await run("in-process", executionRun)({ query: "news" })).channel,
      "deepseek"
    );
  }
  const twentyFirst = await rejection(() =>
    run("in-process", executionRun)({ query: "news" })
  );
  assert.deepEqual(twentyFirst.params, { limit: 20 });
  // The lightweight run is still exhausted; a fresh run is not.
  assert.equal(
    (await rejection(() => run("lightweight")({ query: "news" }))).code,
    "search_run_limit"
  );
  assert.equal(
    (await run("lightweight", crypto.randomUUID())({ query: "news" })).channel,
    "deepseek"
  );
});

test("admission is taken once per logical call and released exactly once", async () => {
  const { gateway, harness, scope } = setup();
  await gateway()({ query: "news" });
  let open!: () => void;
  const gate = new Promise<void>((resolve) => {
    open = resolve;
  });
  harness.adapters.set(
    "deepseek",
    fakeAdapter(async () => {
      await gate;
      return DEEPSEEK_EMPTY;
    })
  );
  // A double release would leave the user's concurrency counter below zero
  // and let a third call in.
  const running = [gateway()({ query: "a" }), gateway()({ query: "b" })];
  await new Promise((resolve) => setImmediate(resolve));
  const third = await rejection(() => gateway()({ query: "c" }));
  assert.equal(third.code, "search_rate_limited");
  open();
  await Promise.all(running);

  // After everything settled the user can hold exactly two slots again.
  const held = [
    reserveSearchAdmission(scope.userId),
    reserveSearchAdmission(scope.userId),
  ];
  assert.throws(() => reserveSearchAdmission(scope.userId), SearchError);
  for (const release of held) {
    release();
  }
});

test("cancellation ends the call at once", async () => {
  const { gateway, harness } = setup();
  withFallback(harness);
  harness.adapters.set(
    "deepseek",
    fakeAdapter(
      (request) =>
        new Promise<SearchAdapterResult>((_resolve, reject) => {
          request.signal.addEventListener(
            "abort",
            () => reject(new DOMException("aborted", "AbortError")),
            { once: true }
          );
        })
    )
  );
  const controller = new AbortController();
  const run = gateway()({ query: "news" }, controller.signal);
  await new Promise((resolve) => setImmediate(resolve));
  controller.abort(new Error("user stopped"));
  await assert.rejects(run, /user stopped/);
  assert.equal(callsOf(harness, "tavily"), 0);
  assert.deepEqual(
    harness.records,
    [],
    "an interrupted attempt is not a provider result"
  );
  // The admission was released.
  harness.adapters.set("deepseek", fakeAdapter(DEEPSEEK_EMPTY));
  assert.equal((await gateway()({ query: "news" })).channel, "deepseek");
});

test("call records are best effort: losing them never affects the result", async () => {
  const { gateway, harness } = setup();
  harness.recordFailures = true;
  const warnings: unknown[] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args);
  };
  try {
    assert.equal((await gateway()({ query: "news" })).channel, "deepseek");
  } finally {
    console.warn = original;
  }
  assert.equal(warnings.length, 1);
  assert.doesNotMatch(JSON.stringify(warnings), /database down/);
});

test("an inconsistent policy never tries one channel twice, and a missing adapter is a local failure", async () => {
  const same = setup({
    adapters: {
      deepseek: fakeAdapter(new SearchError("provider_unavailable")),
    },
  });
  same.harness.policy = {
    channels: [searchChannel()],
    settings: searchSettings({}),
  };
  assert.equal(
    (await rejection(() => same.gateway()({ query: "news" }))).code,
    "provider_unavailable"
  );
  assert.equal(callsOf(same.harness, "deepseek"), 1);

  const missing = setup({
    adapters: { tavily: fakeAdapter(TAVILY_EMPTY) },
  });
  withFallback(missing.harness);
  assert.equal(
    (await rejection(() => missing.gateway()({ query: "news" }))).code,
    "search_unconfigured"
  );
  assert.deepEqual(
    missing.harness.records.map((record) => [
      record.channelId,
      record.errorCode,
      record.externalRequests,
    ]),
    [["deepseek", "search_unconfigured", 0]]
  );
});

test("without a selected service an old backup is ignored", async () => {
  const { gateway, harness } = setup();
  withFallback(harness);
  harness.policy.settings = searchSettings({
    primaryChannelId: null,
  });
  assert.equal(
    (await rejection(() => gateway()({ query: "news" }))).code,
    "search_unconfigured"
  );
  assert.equal(callsOf(harness, "tavily"), 0);
  assert.deepEqual(harness.records, []);
});
