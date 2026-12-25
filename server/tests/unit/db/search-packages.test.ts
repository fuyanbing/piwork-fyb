// biome-ignore-all lint/performance/noAwaitInLoops: The package pipeline and the assertions on it are sequential.
import "../../support/db-env";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { access, mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { sql } from "drizzle-orm";
import { strToU8, zipSync } from "fflate";
import {
  createSearchSchema,
  searchDatabaseConfigured,
} from "../../support/search-db-schema";

/** The ZIP of one package, as an administrator would upload it. */
function packageZip(manifest: object, files: Record<string, string> = {}) {
  const entries = Object.entries({
    "package.json": JSON.stringify(manifest),
    ...files,
  });
  return new Uint8Array(
    zipSync(
      Object.fromEntries(
        entries.map(([path, content]) => [path, strToU8(content)])
      )
    )
  );
}

test("search packages are records: built-ins appear by themselves, an upload is recorded and removable", {
  skip: !searchDatabaseConfigured,
}, async () => {
  const { db, drop } = await createSearchSchema();
  const home = process.cwd();
  // The package root and the managed agent directory follow the working
  // directory: keep both out of the repository.
  const sandbox = await mkdtemp(join(tmpdir(), "piwork-search-packages-"));
  try {
    process.chdir(sandbox);
    // The real path: macOS reaches its temporary folder through a symbolic link.
    const working = process.cwd();
    const { syncBuiltinSearchPackages } = await import(
      "@/lib/pi-packages/builtin"
    );
    const packages = await import("@/lib/pi-packages/bundled");
    const { readWebSearchManifest } = await import(
      "@/lib/pi-packages/web-search"
    );
    const queries = await import("@/lib/db/pi-package-queries");
    const { installUploadedSearchPackage } = await import(
      "@/lib/pi-packages/upload"
    );
    const { PiPackageError, uninstallPiPackage } = await import(
      "@/lib/pi-packages/manager"
    );
    const refusedWith = (code: string) => (error: unknown) =>
      error instanceof PiPackageError && error.code === code;

    const deepseek = packages.bundledPiPackages.find(
      (pkg) => pkg.name === "pi-search-deepseek"
    );
    const tavily = packages.bundledPiPackages.find(
      (pkg) => pkg.name === "pi-search-tavily"
    );
    assert.ok(deepseek && tavily);
    const current = readWebSearchManifest(deepseek);
    assert.ok(current);
    const summary = (webSearch: unknown) =>
      JSON.stringify({
        extensions: 0,
        prompts: 0,
        skills: 0,
        themes: 0,
        webSearch,
      });

    // What the previous flow left behind: records installed by hand.
    const adopted = randomUUID();
    const kept = randomUUID();
    await db.execute(
      sql`INSERT INTO "PiPackage"(id,source,name,"installedPath",system,"resourceSummary") VALUES (${adopted},'bundled:pi-search-deepseek','pi-search-deepseek','/old/bundled/pi-search-deepseek',false,${summary({ ...current, request: { ...current.request, maxQueryLength: 64 } })}::json)`
    );
    await db.execute(
      sql`INSERT INTO "PiPackage"(id,source,name,"installedPath",system,"resourceSummary") VALUES (${kept},'bundled:pi-search-tavily','pi-search-tavily','/old/bundled/pi-search-tavily',false,${summary(readWebSearchManifest(tavily))}::json)`
    );
    for (const id of [adopted, kept]) {
      await db.execute(
        sql`INSERT INTO "SearchChannel"(id,enabled,revision,"credentialVersion","testStatus","testedRevision","testedCredentialVersion") VALUES (${id},true,1,1,'passed',1,1)`
      );
    }

    assert.equal(
      await syncBuiltinSearchPackages(),
      true,
      "records were created or changed"
    );
    const rows = await queries.listPiPackages();
    assert.deepEqual(
      rows.map((row) => row.source).sort(),
      packages.bundledPiPackages
        .map((pkg) => packages.builtinSearchSource(pkg))
        .sort()
    );
    for (const row of rows) {
      assert.equal(row.system, true, row.source);
      assert.ok(
        row.resourceSummary.webSearch,
        `${row.source} declares its service`
      );
      assert.equal(
        row.installedPath,
        resolve(working, "plugins", row.name),
        "nothing is copied into the agent directory"
      );
    }
    // An adopted record keeps its id, so the saved key and the selection survive.
    const adoptedRow = rows.find(
      (row) => row.source === "bundled:pi-search-deepseek"
    );
    assert.equal(adoptedRow?.id, adopted);
    assert.deepEqual(
      adoptedRow?.resourceSummary.webSearch,
      current,
      "the declaration is the one this version ships"
    );
    // A changed declaration outdates the diagnostic of the previous one.
    assert.equal(
      (
        await db.execute(
          sql`SELECT revision FROM "SearchChannel" WHERE id=${adopted}`
        )
      )[0].revision,
      2
    );
    // An unchanged declaration leaves the diagnostic alone.
    assert.equal(
      (
        await db.execute(
          sql`SELECT revision FROM "SearchChannel" WHERE id=${kept}`
        )
      )[0].revision,
      1
    );
    assert.equal(
      await syncBuiltinSearchPackages(),
      false,
      "nothing left to change"
    );
    assert.deepEqual(
      (await queries.listPiPackages()).map((row) => row.id).sort(),
      rows.map((row) => row.id).sort()
    );

    // A search package is never registered with Pi.
    const settings = resolve(working, ".piwork", "pi-agent", "settings.json");
    await assert.rejects(access(settings));

    // An uploaded search plugin becomes a service, kept as one copy.
    const user = randomUUID();
    await db.execute(sql`INSERT INTO "User"(id) VALUES (${user})`);
    const sample = {
      name: "pi-search-sample",
      pi: { extensions: [] },
      piwork: { webSearch: current },
      version: "1.2.3",
    };
    const source = "upload:pi-search-sample@1.2.3";
    const uploaded = await installUploadedSearchPackage(
      packageZip(sample, { "README.md": "# sample" }),
      user
    );
    assert.equal(uploaded.source, source);
    assert.equal(uploaded.version, "1.2.3");
    assert.equal(uploaded.name, "pi-search-sample");
    const record = await queries.getPiPackageBySource(source);
    assert.equal(record?.id, uploaded.id);
    assert.equal(record?.system, false);
    assert.equal(record?.createdBy, user);
    assert.deepEqual(record?.resourceSummary.webSearch, current);
    const stored = resolve(
      working,
      ".piwork",
      "pi-agent",
      "uploaded",
      "pi-search-sample"
    );
    assert.equal(record?.installedPath, stored);
    assert.equal(
      JSON.parse(await readFile(resolve(stored, "package.json"), "utf8")).name,
      "pi-search-sample"
    );
    assert.equal(
      await readFile(resolve(stored, "README.md"), "utf8"),
      "# sample"
    );
    await assert.rejects(access(settings));

    // Every refused upload leaves no record and no copy behind.
    const refused: [Uint8Array, string][] = [
      // The same package under another version.
      [packageZip({ ...sample, version: "1.2.4" }), "alreadyInstalled"],
      // A built-in service cannot be replaced by an upload.
      [
        packageZip({ ...sample, name: "pi-search-deepseek" }),
        "alreadyInstalled",
      ],
      // An ordinary Pi package.
      [
        packageZip({
          name: "pi-search-plain",
          pi: { extensions: [] },
          version: "1.0.0",
        }),
        "notSearch",
      ],
      // An extension declared in the manifest.
      [
        packageZip({ ...sample, pi: { extensions: ["./index.ts"] } }),
        "hasResources",
      ],
      // An extension that only exists as a file.
      [
        packageZip(
          { ...sample, name: "pi-search-with-extension-file" },
          { "extensions/index.ts": "export default () => {}" }
        ),
        "hasResources",
      ],
      // A skill folder, which Pi would load by convention.
      [
        packageZip(
          { ...sample, name: "pi-search-with-skill" },
          {
            "skills/demo/SKILL.md": "---\nname: demo\n---\n",
          }
        ),
        "hasResources",
      ],
      [packageZip({ ...sample, version: "not-a-version" }), "invalidPackage"],
      [packageZip({ ...sample, name: "../escape" }), "invalidPackage"],
      [
        packageZip({ ...sample, piwork: { webSearch: { name: "broken" } } }),
        "invalidPackage",
      ],
    ];
    for (const [content, code] of refused) {
      await assert.rejects(
        installUploadedSearchPackage(content, user),
        refusedWith(code),
        code
      );
    }
    assert.equal((await queries.listPiPackages()).length, rows.length + 1);
    const uploadedRoot = resolve(working, ".piwork", "pi-agent", "uploaded");
    assert.deepEqual(await readdir(uploadedRoot), ["pi-search-sample"]);

    // A built-in service is never removable; an upload is.
    await assert.rejects(
      uninstallPiPackage("bundled:pi-search-deepseek"),
      refusedWith("systemProtected")
    );
    await uninstallPiPackage(source);
    assert.equal(await queries.getPiPackageBySource(source), null);
    assert.equal(
      (
        await db.execute(
          sql`SELECT id FROM "SearchChannel" WHERE id=${uploaded.id}`
        )
      ).length,
      0,
      "the credential of the removed service is gone"
    );
    await assert.rejects(access(stored));
    assert.equal(
      (await queries.getPiPackageBySource("bundled:pi-search-deepseek"))?.id,
      adopted
    );
  } finally {
    process.chdir(home);
    await drop();
    await rm(sandbox, { force: true, recursive: true });
  }
});
