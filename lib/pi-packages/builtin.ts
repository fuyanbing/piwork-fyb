import { resolve } from "node:path";
import {
  bumpSearchChannelRevision,
  createPiPackage,
  getPiPackageBySource,
  listPiPackages,
  updatePiPackage,
} from "@/lib/db/pi-package-queries";
import type { PiPackageResourceSummary } from "@/lib/db/schema";
import { builtinSearchSource, bundledPiPackages } from "./bundled";
import {
  readWebSearchManifest,
  type WebSearchManifest,
  webSearchSchema,
} from "./web-search";

/** Root of the packages that ship with piwork. Nothing is copied anywhere. */
const BUILTIN_PACKAGE_ROOT = resolve(process.cwd(), "plugins");

type BuiltinRecord = {
  installedPath: string;
  name: string;
  source: string;
  version: string;
  webSearch: WebSearchManifest;
};

/** What the running piwork version says one built-in search service is. */
function builtinRecord(pkg: (typeof bundledPiPackages)[number]): BuiltinRecord {
  const webSearch = readWebSearchManifest(pkg);
  if (!webSearch) {
    throw new Error(`${pkg.name} does not declare a search service`);
  }
  return {
    installedPath: resolve(BUILTIN_PACKAGE_ROOT, pkg.name),
    name: pkg.name,
    source: builtinSearchSource(pkg),
    version: pkg.version,
    webSearch,
  };
}

/** A search package is a declaration only: it has no other Pi resource. */
function summaryOf(record: BuiltinRecord): PiPackageResourceSummary {
  return {
    extensions: 0,
    prompts: 0,
    skills: 0,
    themes: 0,
    webSearch: record.webSearch,
  };
}

/** Whether a saved declaration is the one this version ships, defaults included. */
function isCurrentDeclaration(
  saved: unknown,
  next: WebSearchManifest
): boolean {
  const parsed = webSearchSchema.safeParse(saved);
  return parsed.success && JSON.stringify(parsed.data) === JSON.stringify(next);
}

async function createBuiltin(next: BuiltinRecord): Promise<void> {
  try {
    await createPiPackage({
      createdBy: null,
      installedPath: next.installedPath,
      installedSkills: [],
      name: next.name,
      resourceSummary: summaryOf(next),
      source: next.source,
      system: true,
      version: next.version,
    });
  } catch (error) {
    // Another process created the same record first; the source is unique.
    if (!(await getPiPackageBySource(next.source))) {
      throw error;
    }
  }
}

let syncing: Promise<boolean> | null = null;

/**
 * Keeps one package record per search service that ships with piwork. A
 * search package is a declaration only, so the record is all the runtime
 * needs: nothing is written to disk or registered with Pi. An existing record
 * keeps its id, and with it the saved key and the selection.
 *
 * Resolves to true when a record was created or changed.
 */
export function syncBuiltinSearchPackages(): Promise<boolean> {
  syncing ??= (async () => {
    const rows = await listPiPackages();
    let changed = false;
    for (const pkg of bundledPiPackages) {
      const next = builtinRecord(pkg);
      const row = rows.find((entry) => entry.source === next.source);
      if (!row) {
        // biome-ignore lint/performance/noAwaitInLoops: Records are reconciled one package at a time, in a fixed order
        await createBuiltin(next);
        changed = true;
        continue;
      }
      const declarationChanged = !isCurrentDeclaration(
        row.resourceSummary.webSearch,
        next.webSearch
      );
      if (
        !declarationChanged &&
        row.version === next.version &&
        row.system &&
        row.installedPath === next.installedPath &&
        row.installedSkills.length === 0
      ) {
        continue;
      }
      await updatePiPackage(next.source, {
        installedPath: next.installedPath,
        installedSkills: [],
        resourceSummary: summaryOf(next),
        system: true,
        version: next.version,
      });
      if (declarationChanged) {
        // The diagnostic tested the previous request, so it no longer
        // describes this service until it is tested again. The key is kept.
        await bumpSearchChannelRevision(row.id);
      }
      changed = true;
    }
    return changed;
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}
