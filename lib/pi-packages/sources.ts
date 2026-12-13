/**
 * Source kinds of a package record. A leaf on purpose: the admin page reads
 * them in the browser, so nothing here loads a manifest or the database.
 */

/** A search service that ships with piwork. */
export const BUILTIN_SOURCE_PREFIX = "bundled:";
/** A search plugin an administrator uploaded. */
export const UPLOAD_SOURCE_PREFIX = "upload:";

export function isBuiltinSource(source: string): boolean {
  return source.startsWith(BUILTIN_SOURCE_PREFIX);
}

export function isUploadSource(source: string): boolean {
  return source.startsWith(UPLOAD_SOURCE_PREFIX);
}

/** Source of the record of one uploaded package. */
export function uploadSource(name: string, version: string): string {
  return `${UPLOAD_SOURCE_PREFIX}${name}@${version}`;
}
