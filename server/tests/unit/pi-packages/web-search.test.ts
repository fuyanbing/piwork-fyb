// biome-ignore-all lint/performance/noAwaitInLoops: Package lifecycle operations are sequential.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import test from "node:test";
import {
  builtinSearchPackage,
  builtinSearchSource,
  bundledPiPackages,
} from "@/lib/pi-packages/bundled";
import {
  countPackageResourceFiles,
  readPiManifest,
} from "@/lib/pi-packages/resources";
import {
  declaresWebSearch,
  readWebSearchManifest,
  searchPackageProblem,
  searchPackageShipsResources,
} from "@/lib/pi-packages/web-search";
import { packageSearchAdapter } from "@/lib/search/adapters/package-http";

const pkg = builtinSearchPackage("bundled:pi-search-searchapi");
assert.ok(pkg);
test("a built-in search package is known by its record source alone", () => {
  // The record is all the runtime needs: nothing installs these packages.
  for (const entry of bundledPiPackages) {
    assert.equal(builtinSearchPackage(builtinSearchSource(entry)), entry);
  }
  for (const other of [
    "bundled:pi-search-unknown",
    "npm:pi-search-deepseek@1.0.0",
    "upload:pi-search-deepseek@1.0.0",
    resolve("plugins", "pi-search-deepseek"),
  ]) {
    assert.equal(builtinSearchPackage(other), undefined, other);
  }
});
test("rejects unsafe URLs, arbitrary code and malformed mappings, leaves ordinary Pi packages alone", () => {
  assert.equal(
    readWebSearchManifest({ pi: { extensions: ["index.ts"] } }),
    undefined
  );
  assert.throws(() =>
    readWebSearchManifest({ ...pkg, pi: { extensions: ["index.ts"] } })
  );
  for (const mismatch of [
    { endpoint: "https://127.0.0.1/" },
    { endpoint: "https://root:x@sample.org/" },
    { registrationUrl: "javascript:foo" },
    { endpoint: "http://example.org/" },
    { query: "__proto__" },
    { entry: "./run.mjs" },
    { auth: "cookie" },
  ]) {
    assert.throws(() =>
      readWebSearchManifest({
        ...pkg,
        piwork: {
          webSearch: {
            ...pkg.piwork.webSearch,
            request: { ...pkg.piwork.webSearch.request, ...mismatch },
          },
        },
      })
    );
  }
  // An upload is classified by the same rules before anything is written.
  assert.equal(declaresWebSearch({ pi: { extensions: [] } }), false);
  assert.equal(declaresWebSearch(pkg), true);
  assert.equal(searchPackageProblem(pkg), null);
  assert.equal(
    searchPackageProblem({ ...pkg, pi: { extensions: ["index.ts"] } }),
    "piResources"
  );
  assert.equal(
    searchPackageProblem({
      pi: { extensions: [] },
      piwork: { webSearch: { name: "x" } },
    }),
    "invalidDeclaration"
  );
});
test("a search package is configuration only and may not declare any Pi resource", () => {
  const { piwork } = pkg;
  // Empty declarations load nothing from the package and are accepted.
  assert.ok(
    readWebSearchManifest({
      pi: { extensions: [], prompts: [], skills: [], themes: [] },
      piwork,
    })
  );
  for (const pi of [
    { extensions: [], skills: ["./skills"] },
    { extensions: [], prompts: ["./prompts/*.md"] },
    { extensions: [], themes: ["./themes/x.json"] },
    { extensions: [], skills: "./skills" },
    { extensions: ["./index.ts"] },
    {},
  ]) {
    assert.throws(
      () => readWebSearchManifest({ pi, piwork }),
      JSON.stringify(pi)
    );
  }
  // A package without a search manifest is an ordinary Pi package.
  assert.equal(
    readWebSearchManifest({ pi: { skills: ["./skills"] } }),
    undefined
  );
});
test("a skill directory fails the gate even when the manifest declares nothing", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "piwork-search-res-"));
  try {
    assert.equal(
      searchPackageShipsResources({
        extensions: 0,
        prompts: 0,
        skills: 0,
        themes: 0,
      }),
      false
    );
    for (const type of ["extensions", "prompts", "skills", "themes"] as const) {
      assert.equal(
        searchPackageShipsResources({
          extensions: 0,
          prompts: 0,
          skills: 0,
          themes: 0,
          [type]: 1,
        }),
        true,
        type
      );
    }
    // Pi falls back to conventional directories; so does the install pipeline.
    await mkdir(resolve(root, "skills", "demo"), { recursive: true });
    await writeFile(
      resolve(root, "skills", "demo", "SKILL.md"),
      "---\nname: demo\n---\n"
    );
    await writeFile(
      resolve(root, "package.json"),
      JSON.stringify({ ...pkg, pi: { extensions: [] } })
    );
    const manifest = await readPiManifest(root);
    assert.deepEqual(
      Object.fromEntries(
        await Promise.all(
          (["extensions", "prompts", "skills", "themes"] as const).map(
            async (type) => [
              type,
              await countPackageResourceFiles(root, type, manifest),
            ]
          )
        )
      ),
      { extensions: 0, prompts: 0, skills: 1, themes: 0 }
    );
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
test("a Pi package can declare JSON POST with header authentication and result limits", async () => {
  const manifest = readWebSearchManifest(pkg);
  assert.ok(manifest);
  const adapter = packageSearchAdapter(
    {
      ...manifest,
      request: {
        ...manifest.request,
        auth: "x-api-key",
        limit: "num",
        method: "POST",
      },
    },
    (_input, init) => {
      assert.equal(init?.method, "POST");
      assert.equal(new Headers(init?.headers).get("x-api-key"), "secret");
      assert.equal(init?.redirect, "error");
      assert.deepEqual(JSON.parse(String(init?.body)), { num: 1, q: "pi" });
      return Promise.resolve(
        Response.json({
          organic_results: [
            { link: "https://pi.dev/", title: "Pi" },
            { link: "https://example.org/", title: "Extra" },
          ],
        })
      );
    }
  );
  assert.equal(
    (
      await adapter.search({
        apiKey: "secret",
        limit: 1,
        query: "pi",
        signal: AbortSignal.timeout(1000),
      })
    ).results.length,
    1
  );
});
