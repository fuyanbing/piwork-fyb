import { unzipSync } from "fflate";

/**
 * Reader of an uploaded Pi plugin. It accepts a declaration only: a small
 * `package.json` and whatever documentation comes with it. Nothing here
 * writes to disk, and no file of the package is ever executed.
 */

/** A search plugin is a declaration of about one kilobyte. */
export const MAX_PLUGIN_UPLOAD_BYTES = 256 * 1024;
const MAX_PLUGIN_UPLOAD_ENTRIES = 100;
const MAX_PLUGIN_UPLOAD_TOTAL_BYTES = 1024 * 1024;
const MAX_MANIFEST_BYTES = 64 * 1024;

/** Editors and version control add these; they are not part of the package. */
const IGNORED_SEGMENTS = new Set([
  ".DS_Store",
  ".git",
  ".github",
  ".gitlab",
  ".idea",
  ".vscode",
  "__MACOSX",
  "node_modules",
]);

export type PluginUploadErrorCode =
  /** Not a readable ZIP of one package. */
  "invalidArchive" | "invalidManifest" | "noManifest" | "tooLarge";

export class PluginUploadError extends Error {
  readonly code: PluginUploadErrorCode;

  constructor(code: PluginUploadErrorCode) {
    super(code);
    this.name = "PluginUploadError";
    this.code = code;
  }
}

export type PluginUploadPackage = {
  /** Package files, with paths relative to the package root. */
  files: { content: Uint8Array; path: string }[];
  /** The parsed root `package.json`. */
  manifest: unknown;
};

/** A normalized entry name, or an error for anything that is not a plain relative path. */
function entryPath(raw: string): string {
  const path = raw.replaceAll("\\", "/");
  if (path.startsWith("/") || /^[A-Za-z]:/.test(path) || path.includes("\0")) {
    throw new PluginUploadError("invalidArchive");
  }
  const segments = path.replace(/\/$/, "").split("/");
  if (
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new PluginUploadError("invalidArchive");
  }
  return path;
}

function ignored(path: string): boolean {
  return (
    path.endsWith("/") ||
    path.split("/").some((segment) => IGNORED_SEGMENTS.has(segment))
  );
}

/** Reads the central directory only: names and sizes, never file contents. */
function scan(content: Uint8Array): { path: string; size: number }[] {
  const entries: { path: string; size: number }[] = [];
  const seen = new Set<string>();
  try {
    unzipSync(content, {
      filter(entry) {
        const path = entryPath(entry.name);
        if (seen.has(path)) {
          throw new PluginUploadError("invalidArchive");
        }
        seen.add(path);
        if (!ignored(path)) {
          entries.push({ path, size: entry.originalSize });
        }
        return false;
      },
    });
  } catch (cause) {
    if (cause instanceof PluginUploadError) {
      throw cause;
    }
    // biome-ignore lint/style/useErrorCause: A parser error names archive internals and is of no use to the administrator
    throw new PluginUploadError("invalidArchive");
  }
  return entries;
}

function tooLarge(): PluginUploadError {
  return new PluginUploadError("tooLarge");
}

/**
 * Reads one package out of a ZIP. Its `package.json` is at the root, or in
 * the only top-level folder, as GitHub and Finder archive a project.
 */
export function inspectPluginUpload(content: Uint8Array): PluginUploadPackage {
  if (content.byteLength > MAX_PLUGIN_UPLOAD_BYTES) {
    throw tooLarge();
  }
  const entries = scan(content);
  const manifests = entries.filter(
    (entry) =>
      entry.path === "package.json" ||
      (entry.path.split("/").length === 2 &&
        entry.path.endsWith("/package.json"))
  );
  if (manifests.length === 0) {
    throw new PluginUploadError("noManifest");
  }
  if (manifests.length > 1) {
    throw new PluginUploadError("invalidArchive");
  }
  const root = manifests[0].path.slice(0, -"package.json".length);
  if (entries.some((entry) => !entry.path.startsWith(root))) {
    // Files next to the package folder: it is not one package.
    throw new PluginUploadError("invalidArchive");
  }
  if (entries.length > MAX_PLUGIN_UPLOAD_ENTRIES) {
    throw tooLarge();
  }
  let archive: Record<string, Uint8Array>;
  try {
    archive = unzipSync(content, {
      filter(entry) {
        const path = entryPath(entry.name);
        return !ignored(path) && path.startsWith(root);
      },
    });
  } catch {
    // biome-ignore lint/style/useErrorCause: A parser error names archive internals and is of no use to the administrator
    throw new PluginUploadError("invalidArchive");
  }
  const files = Object.entries(archive).map(([path, bytes]) => ({
    content: bytes,
    path: entryPath(path).slice(root.length),
  }));
  if (
    files.length > MAX_PLUGIN_UPLOAD_ENTRIES ||
    files.reduce((sum, file) => sum + file.content.byteLength, 0) >
      MAX_PLUGIN_UPLOAD_TOTAL_BYTES
  ) {
    // Inflated sizes are checked too: a central directory can understate them.
    throw tooLarge();
  }
  const manifestBytes = archive[`${root}package.json`];
  if (!manifestBytes || manifestBytes.byteLength > MAX_MANIFEST_BYTES) {
    throw new PluginUploadError("invalidManifest");
  }
  let manifest: unknown;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(
      manifestBytes
    );
    manifest = JSON.parse(
      text.charCodeAt(0) === 0xfe_ff ? text.slice(1) : text
    );
  } catch {
    // biome-ignore lint/style/useErrorCause: A parse error carries package content and is of no use to the administrator
    throw new PluginUploadError("invalidManifest");
  }
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new PluginUploadError("invalidManifest");
  }
  return {
    files: files.sort((a, b) => a.path.localeCompare(b.path)),
    manifest,
  };
}
