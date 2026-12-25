import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { build } from "esbuild";

test("search availability requires an enabled member and never exposes provider configuration", async () => {
  const directory = await mkdtemp(
    path.join(tmpdir(), "search-capability-route-")
  );
  const state = {
    authenticated: false,
    available: true,
    calls: [] as string[],
    fail: false,
    memberEnabled: false,
  };
  const scope = globalThis as typeof globalThis & {
    webSearchCapabilityTest?: typeof state;
  };
  scope.webSearchCapabilityTest = state;
  try {
    const outfile = path.join(directory, "route.mjs");
    await build({
      bundle: true,
      entryPoints: ["app/(chat)/api/search/capability/route.ts"],
      format: "esm",
      outfile,
      platform: "node",
      plugins: [
        {
          name: "search-capability-fixtures",
          setup(builder) {
            builder.onResolve({ filter: /^@\// }, (args) => ({
              namespace: "fixture",
              path: args.path,
            }));
            builder.onLoad({ filter: /.*/, namespace: "fixture" }, (args) => {
              const preamble =
                "const state = () => globalThis.webSearchCapabilityTest;";
              let contents: string;
              if (args.path.endsWith("/auth")) {
                contents =
                  'export async function auth() { return state().authenticated ? { user: { type: "regular", id: "member" } } : null; }';
              } else if (args.path.endsWith("/organization-queries")) {
                contents =
                  'export async function getMemberByUserId(id) { state().calls.push("member:" + id); return { status: state().memberEnabled ? "enabled" : "disabled" }; }';
              } else if (args.path.endsWith("/errors")) {
                contents =
                  'export class ChatbotError { constructor(code) { this.code = code; } toResponse() { return Response.json({ error: this.code }, { status: this.code.startsWith("unauthorized") ? 401 : 403 }); } }';
              } else {
                contents =
                  'export async function getSearchCapability() { state().calls.push("capability"); if (state().fail) throw Error("credential-private-key"); return { capable: state().available, policy: { apiKey: "credential-private-key", provider: "private-provider" } }; }';
              }
              return { contents: preamble + contents, loader: "js" };
            });
          },
        },
      ],
    });
    const { GET } = await import(outfile);
    assert.equal((await GET()).status, 401);
    assert.deepEqual(state.calls, []);
    state.authenticated = true;
    assert.equal((await GET()).status, 403);
    assert.deepEqual(state.calls, ["member:member"]);
    state.memberEnabled = true;
    const assertAvailability = async (available: boolean) => {
      state.available = available;
      const response = await GET();
      assert.match(response.headers.get("Cache-Control"), /private, no-store/);
      assert.deepEqual(await response.json(), { available });
    };
    await assertAvailability(true);
    await assertAvailability(false);
    state.fail = true;
    const failed = await GET();
    assert.equal(failed.status, 503);
    assert.deepEqual(await failed.json(), { available: false });
  } finally {
    scope.webSearchCapabilityTest = undefined;
    await rm(directory, { force: true, recursive: true });
  }
});
