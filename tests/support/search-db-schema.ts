// biome-ignore-all lint/performance/noAwaitInLoops: Migration statements must execute in order.
// Database support of the search tests: the search tables in a private schema.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";

const MIGRATIONS = [
  "0030_search_settings",
  "0031_search_single_service",
  "0032_search_packages",
  "0033_search_credential_cleanup",
];

/** The tables the search migrations refer to, with the columns the queries read. */
const BASE_TABLES = [
  'CREATE TABLE "User" (id uuid PRIMARY KEY)',
  'CREATE TABLE "ModelProviderPlugin" (id uuid PRIMARY KEY)',
  'CREATE TABLE "PiPackage" (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),"source" varchar UNIQUE,"createdAt" timestamp DEFAULT now(),"createdBy" uuid,"installedSkills" json DEFAULT \'[]\',"installedPath" text DEFAULT \'/tmp/test\',"name" text DEFAULT \'test\',"system" boolean DEFAULT false,"updatedAt" timestamp DEFAULT now(),"version" text DEFAULT \'1.0.0\',"resourceSummary" json NOT NULL)',
  'CREATE TABLE "Skill" ("createdAt" timestamp DEFAULT now(),"description" varchar NOT NULL DEFAULT \'\',"displayName" text NOT NULL DEFAULT \'\',"enabled" boolean DEFAULT true,"name" varchar PRIMARY KEY,"relativePath" text NOT NULL DEFAULT \'\',"source" varchar NOT NULL DEFAULT \'upload\',"sourcePackage" varchar,"updatedAt" timestamp DEFAULT now(),"uploadedBy" uuid,"version" varchar DEFAULT \'\')',
].join("; ");

/**
 * The scripted and CI runs set PIWORK_TEST_REQUIRE_DB=1: there a missing
 * database is a failure. Elsewhere the tests are skipped, because there is
 * nothing to connect to.
 */
export const searchDatabaseRequired =
  process.env.PIWORK_TEST_REQUIRE_DB === "1";
export const searchDatabaseConfigured =
  Boolean(process.env.POSTGRES_URL) || searchDatabaseRequired;

export type SearchSchema = {
  db: ReturnType<typeof getDb>;
  /** Restores the connection string and removes the schema. */
  drop: () => Promise<void>;
};

/** A private schema with the search tables, selected through POSTGRES_URL. */
export async function createSearchSchema(): Promise<SearchSchema> {
  const original = process.env.POSTGRES_URL;
  assert.ok(
    original,
    "POSTGRES_URL is not set, so this run did not exercise the database"
  );
  const control = getDb();
  const schema = `search_pkg_${crypto.randomUUID().replaceAll("-", "")}`;
  const drop = async () => {
    process.env.POSTGRES_URL = original;
    await control.execute(sql.raw(`DROP SCHEMA "${schema}" CASCADE`));
  };
  await control.execute(sql.raw(`CREATE SCHEMA "${schema}"`));
  const url = new URL(original);
  url.searchParams.set("options", `-c search_path=${schema}`);
  process.env.POSTGRES_URL = url.href;
  try {
    const db = getDb();
    await db.execute(sql.raw(BASE_TABLES));
    for (const name of MIGRATIONS) {
      const script = (
        await readFile(`lib/db/migrations/${name}.sql`, "utf8")
      ).replaceAll('"public".', `"${schema}".`);
      for (const statement of script.split("--> statement-breakpoint")) {
        if (statement.trim()) {
          await db.execute(sql.raw(statement));
        }
      }
    }
    return { db, drop };
  } catch (error) {
    await drop();
    throw error;
  }
}
