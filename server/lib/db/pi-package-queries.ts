import "server-only";

import { asc, eq, sql } from "drizzle-orm";
import { ChatbotError } from "../errors";
import { getDb } from "./client";
import {
  type PiPackageRecord,
  type PiPackageResourceSummary,
  piPackage,
  searchChannel,
  searchSettings,
} from "./schema";

const db = getDb();

async function wrapDatabase<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw new ChatbotError("bad_request:database", { cause: error });
  }
}

export function listPiPackages(): Promise<PiPackageRecord[]> {
  return wrapDatabase(() =>
    db.select().from(piPackage).orderBy(asc(piPackage.createdAt))
  );
}

export function getPiPackageBySource(
  source: string
): Promise<PiPackageRecord | null> {
  return wrapDatabase(async () => {
    const [record] = await db
      .select()
      .from(piPackage)
      .where(eq(piPackage.source, source))
      .limit(1);
    return record ?? null;
  });
}

export function getSystemPiPackage(): Promise<PiPackageRecord | null> {
  return wrapDatabase(async () => {
    const [record] = await db
      .select()
      .from(piPackage)
      .where(eq(piPackage.system, true))
      .limit(1);
    return record ?? null;
  });
}

export function getPiPackageByName(
  name: string
): Promise<PiPackageRecord | null> {
  return wrapDatabase(async () => {
    const [record] = await db
      .select()
      .from(piPackage)
      .where(eq(piPackage.name, name))
      .limit(1);
    return record ?? null;
  });
}

/**
 * Marks the configuration of a search service as changed, so a diagnostic
 * that tested the previous declaration reads as outdated.
 */
export function bumpSearchChannelRevision(packageId: string): Promise<void> {
  return wrapDatabase(async () => {
    await db
      .update(searchChannel)
      .set({ revision: sql`${searchChannel.revision}+1` })
      .where(eq(searchChannel.id, packageId));
  });
}

export function createPiPackage(input: {
  createdBy: string | null;
  installedPath: string;
  installedSkills: string[];
  name: string;
  resourceSummary: PiPackageResourceSummary;
  source: string;
  system: boolean;
  version: string;
}): Promise<PiPackageRecord> {
  return wrapDatabase(async () => {
    const [record] = await db.insert(piPackage).values(input).returning();
    return record;
  });
}

export function updatePiPackage(
  source: string,
  set: Partial<{
    installedPath: string;
    installedSkills: string[];
    name: string;
    resourceSummary: PiPackageResourceSummary;
    system: boolean;
    updatedAt: Date;
    version: string;
  }>
): Promise<PiPackageRecord | null> {
  return wrapDatabase(async () => {
    const [record] = await db
      .update(piPackage)
      .set({ ...set, updatedAt: new Date() })
      .where(eq(piPackage.source, source))
      .returning();
    return record ?? null;
  });
}

export function deletePiPackage(source: string): Promise<boolean> {
  return wrapDatabase(async () =>
    db.transaction(async (tx) => {
      const [pkg] = await tx
        .select()
        .from(piPackage)
        .where(eq(piPackage.source, source))
        .for("update");
      if (!pkg) {
        return false;
      }
      await tx
        .update(searchSettings)
        .set({
          enabled: false,
          primaryChannelId: null,
          revision: sql`${searchSettings.revision}+1`,
        })
        .where(eq(searchSettings.primaryChannelId, pkg.id));
      await tx.delete(piPackage).where(eq(piPackage.id, pkg.id));
      return true;
    })
  );
}

/** Revoke search before disk cleanup, retaining the package record for retry. */
export async function revokePiPackageSearch(source: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [pkg] = await tx
      .select()
      .from(piPackage)
      .where(eq(piPackage.source, source))
      .for("update");
    if (!pkg) {
      return;
    }
    await tx
      .update(searchSettings)
      .set({
        enabled: false,
        primaryChannelId: null,
        revision: sql`${searchSettings.revision}+1`,
      })
      .where(eq(searchSettings.primaryChannelId, pkg.id));
    await tx.delete(searchChannel).where(eq(searchChannel.id, pkg.id));
    const { webSearch: _removed, ...summary } = pkg.resourceSummary;
    await tx
      .update(piPackage)
      .set({ resourceSummary: summary })
      .where(eq(piPackage.id, pkg.id));
  });
}
