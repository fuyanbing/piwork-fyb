import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { getPiPackageByName } from "@/lib/db/pi-package-queries";
import { uploadedPackageDir } from "./agent-dir";
import {
  enqueueMutation,
  type InstallPiPackageResult,
  PiPackageError,
  registerInstalledPackage,
} from "./manager";
import { uploadSource } from "./sources";
import { inspectPluginUpload } from "./upload-archive";
import { declaresWebSearch, searchPackageProblem } from "./web-search";

/** npm's rules for a package name, and a plain semantic version. */
const NAME_PATTERN = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const VERSION_PATTERN =
  /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

function invalidPackage(detail: string): PiPackageError {
  return new PiPackageError("invalidPackage", "Invalid plugin package", detail);
}

/**
 * Adds a search service from a Pi plugin the administrator uploaded. As for
 * every search package it has to be a declaration only: nothing in it is
 * executed, registered with Pi, or read again once it is recorded.
 */
export async function installUploadedSearchPackage(
  content: Uint8Array,
  userId: string
): Promise<InstallPiPackageResult> {
  const uploaded = inspectPluginUpload(content);
  const { manifest } = uploaded;
  const { name, version } = manifest as {
    name?: unknown;
    version?: unknown;
  };
  if (
    typeof name !== "string" ||
    name.length > 128 ||
    !NAME_PATTERN.test(name)
  ) {
    throw invalidPackage("Invalid package name");
  }
  if (
    typeof version !== "string" ||
    version.length > 64 ||
    !VERSION_PATTERN.test(version)
  ) {
    throw invalidPackage("Invalid package version");
  }
  if (!declaresWebSearch(manifest)) {
    throw new PiPackageError(
      "notSearch",
      "Package does not declare web search"
    );
  }
  const problem = searchPackageProblem(manifest);
  if (problem === "piResources") {
    throw new PiPackageError(
      "hasResources",
      "Search packages must not declare Pi resources"
    );
  }
  if (problem === "invalidDeclaration") {
    throw invalidPackage("Invalid web search declaration");
  }
  const source = uploadSource(name, version);
  // Refused before queueing when the answer is already known; checked again inside.
  if (await getPiPackageByName(name)) {
    throw new PiPackageError("alreadyInstalled", source);
  }

  return enqueueMutation(async () => {
    // One record per package name: a service is never listed twice, and a
    // built-in one cannot be replaced by an upload.
    if (await getPiPackageByName(name)) {
      throw new PiPackageError("alreadyInstalled", source);
    }
    const target = uploadedPackageDir(name);
    await rm(target, { force: true, recursive: true });
    await mkdir(target, { mode: 0o700, recursive: true });
    await Promise.all(
      uploaded.files.map(async (file) => {
        const path = join(target, file.path);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, file.content, { mode: 0o600 });
      })
    );
    try {
      return await registerInstalledPackage({
        installedPath: target,
        requireWebSearch: true,
        source,
        userId,
      });
    } catch (error) {
      // Nothing is kept of a package that was refused.
      await rm(target, { force: true, recursive: true });
      if (error instanceof PiPackageError) {
        throw error;
      }
      // biome-ignore lint/style/useErrorCause: detail 供 API 返回失败原因,不是 cause
      throw new PiPackageError(
        "installFailed",
        `Failed to process ${source}`,
        error instanceof Error ? error.message : undefined
      );
    }
  });
}
