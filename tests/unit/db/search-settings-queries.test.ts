// biome-ignore-all lint/performance/noAwaitInLoops: Migration statements must execute in order.
import "../../support/db-env";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import {
  loadSearchPolicySnapshot,
  recordSearchChannelTest,
  SearchSettingsConflictError,
  saveSearchPolicy,
} from "@/lib/db/search-settings-queries";
import { bundledPiPackages } from "@/lib/pi-packages/bundled";
import { readWebSearchManifest } from "@/lib/pi-packages/web-search";

/**
 * The scripted and CI runs set PIWORK_TEST_REQUIRE_DB=1: there a missing
 * database is a failure. Elsewhere the test is skipped, because there is
 * nothing to connect to.
 */
const requireDatabase = process.env.PIWORK_TEST_REQUIRE_DB === "1";

test("package search persists atomically, rejects missing installations and cascades credential deletion", {
  skip: !process.env.POSTGRES_URL && !requireDatabase,
}, async () => {
  const original = process.env.POSTGRES_URL;
  assert.ok(
    original,
    "POSTGRES_URL is not set, so this run did not exercise the database"
  );
  const control = getDb();
  const schema = `search_pkg_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    await control.execute(sql.raw(`CREATE SCHEMA "${schema}"`));
    const url = new URL(original);
    url.searchParams.set("options", `-c search_path=${schema}`);
    process.env.POSTGRES_URL = url.href;
    const db = getDb();
    await db.execute(
      sql.raw(
        'CREATE TABLE "User" (id uuid PRIMARY KEY); CREATE TABLE "ModelProviderPlugin" (id uuid PRIMARY KEY); CREATE TABLE "PiPackage" (id uuid PRIMARY KEY,"source" varchar UNIQUE,"createdAt" timestamp DEFAULT now(),"createdBy" uuid,"installedSkills" json DEFAULT \'[]\',"installedPath" text DEFAULT \'/tmp/test\',"name" text DEFAULT \'test\',"system" boolean DEFAULT false,"updatedAt" timestamp DEFAULT now(),"version" text DEFAULT \'1.0.0\',"resourceSummary" json NOT NULL);'
      )
    );
    for (const name of [
      "0030_search_settings",
      "0031_search_single_service",
      "0032_search_packages",
    ]) {
      const script = (
        await readFile(`lib/db/migrations/${name}.sql`, "utf8")
      ).replaceAll('"public".', `"${schema}".`);
      for (const statement of script.split("--> statement-breakpoint")) {
        if (statement.trim()) {
          await db.execute(sql.raw(statement));
        }
      }
    }
    const user = crypto.randomUUID();
    const id = crypto.randomUUID();
    await db.execute(sql`INSERT INTO "User"(id) VALUES (${user})`);
    const summary = JSON.stringify({
      webSearch: readWebSearchManifest(bundledPiPackages[0]),
    });
    await db.execute(
      sql`INSERT INTO "PiPackage"(id,source,"resourceSummary") VALUES(${id},'test-package',${summary}::json)`
    );
    const patch = {
      channels: [
        {
          credential: { action: "replace" as const, apiKey: "private-key" },
          credentialRef: null,
          credentialSource: "dedicated" as const,
          enabled: true,
          id,
          publicConfig: {},
        },
      ],
      expectedRevision: 0,
      settings: { enabled: true, primaryChannelId: id },
      userId: user,
    };
    assert.deepEqual(await saveSearchPolicy(patch), { revision: 1 });
    const saved = await loadSearchPolicySnapshot();
    assert.equal(saved.settings?.primaryChannelId, id);
    assert.ok(saved.channels[0].encryptedCredentials);
    assert.ok(!JSON.stringify(saved).includes("private-key"));
    await assert.rejects(saveSearchPolicy(patch), SearchSettingsConflictError);
    assert.equal(
      await recordSearchChannelTest(
        id,
        { channelCredentialVersion: 1, credentialVersion: 1, revision: 1 },
        { durationMs: 5, errorCode: null, status: "passed" }
      ),
      true
    );
    // The production delete query uses this isolated database when first imported.
    const { deletePiPackage, revokePiPackageSearch } = await import(
      "@/lib/db/pi-package-queries"
    );
    await revokePiPackageSearch("test-package");
    assert.equal(
      (await db.execute(sql`SELECT id FROM "PiPackage" WHERE id=${id}`)).length,
      1
    );
    const removed = await loadSearchPolicySnapshot();
    assert.equal(removed.settings?.enabled, false);
    assert.equal(removed.settings?.primaryChannelId, null);
    assert.deepEqual(removed.channels, []);
    await assert.rejects(
      saveSearchPolicy({
        ...patch,
        expectedRevision: removed.settings?.revision ?? 0,
      }),
      SearchSettingsConflictError
    );
    await deletePiPackage("test-package");
  } finally {
    process.env.POSTGRES_URL = original;
    await control.execute(sql.raw(`DROP SCHEMA "${schema}" CASCADE`));
  }
});
