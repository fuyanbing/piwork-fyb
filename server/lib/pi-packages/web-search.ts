import { z } from "zod";
import { publicSourceUrl } from "@/lib/search/protocol";

const field = z
  .string()
  .regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/)
  .refine((v) => !["constructor", "prototype", "__proto__"].includes(v));
const url = z
  .string()
  .url()
  .refine(
    (v) =>
      v.startsWith("https://") &&
      Boolean(publicSourceUrl(v)) &&
      !new URL(v).hash
  );
const recency = z.discriminatedUnion("kind", [
  z
    .object({
      field,
      kind: z.literal("enum"),
      values: z
        .object({
          day: z.string(),
          month: z.string(),
          week: z.string(),
          year: z.string(),
        })
        .strict(),
    })
    .strict(),
  z.object({ field, kind: z.literal("iso-date") }).strict(),
  z.object({ kind: z.literal("query-date") }).strict(),
]);
// Packages describe one bounded HTTP request. No package code is evaluated by search.
export const webSearchSchema = z
  .object({
    name: z.string().trim().min(1).max(64),
    registrationUrl: url,
    request: z
      .object({
        auth: z.enum(["bearer", "x-api-key", "x-subscription-token"]),
        endpoint: url,
        fixed: z.record(z.string(), z.unknown()).optional(),
        limit: field.optional(),
        maxQueryLength: z.number().int().min(1).max(500).default(500),
        method: z.enum(["GET", "POST"]),
        originalQuery: field.optional(),
        query: field,
        recency: recency.optional(),
      })
      .strict(),
    response: z
      .object({
        date: field.optional(),
        items: z.array(field).min(1).max(5),
        snippet: z.array(field).min(1).max(5),
        title: field,
        url: field,
      })
      .strict(),
  })
  .strict()
  .superRefine((v, ctx) => {
    const r = v.request;
    const keys = [
      r.query,
      r.originalQuery,
      r.limit,
      r.recency && "field" in r.recency ? r.recency.field : undefined,
    ].filter((value): value is string => typeof value === "string");
    if (
      new Set(keys).size !== keys.length ||
      keys.some((k) => Object.hasOwn(r.fixed ?? {}, k)) ||
      JSON.stringify(r.fixed ?? {}).length > 4096 ||
      Object.keys(r.fixed ?? {}).some((k) => !field.safeParse(k).success)
    ) {
      ctx.addIssue({ code: "custom", message: "Conflicting request fields" });
    }
  });
export type WebSearchManifest = z.infer<typeof webSearchSchema>;

/**
 * A search package is configuration only. `pi.extensions` has to be declared
 * empty, and the other resource fields (the only ones Pi reads, each as an
 * array of strings) are accepted only as empty arrays.
 */
const noPiResources = z.object({
  pi: z.object({
    extensions: z.array(z.never()),
    prompts: z.array(z.never()).optional(),
    skills: z.array(z.never()).optional(),
    themes: z.array(z.never()).optional(),
  }),
});

function webSearchDeclaration(pkg: unknown): unknown {
  return (pkg as { piwork?: { webSearch?: unknown } } | null)?.piwork
    ?.webSearch;
}

/** True when a package claims to provide a search service, valid or not. */
export function declaresWebSearch(pkg: unknown): boolean {
  return webSearchDeclaration(pkg) !== undefined;
}

export type SearchPackageProblem =
  /** It declares Pi resources besides the search service. */
  | "piResources"
  /** The search declaration itself does not follow the protocol. */
  | "invalidDeclaration";

/** Why a package cannot be a search service; null when its declaration is valid. */
export function searchPackageProblem(
  pkg: unknown
): SearchPackageProblem | null {
  if (!noPiResources.safeParse(pkg).success) {
    return "piResources";
  }
  return webSearchSchema.safeParse(webSearchDeclaration(pkg)).success
    ? null
    : "invalidDeclaration";
}

export function readWebSearchManifest(pkg: unknown) {
  const value = webSearchDeclaration(pkg);
  if (value === undefined) {
    return;
  }
  if (!noPiResources.safeParse(pkg).success) {
    throw new Error(
      "Search packages must not declare Pi resources: pi.extensions, pi.skills, pi.prompts and pi.themes have to be empty arrays"
    );
  }
  return webSearchSchema.parse(value);
}

/**
 * The manifest cannot see conventional directories, which Pi and the install
 * pipeline both fall back to. A package that counts any resource on disk is
 * not accepted as a search service either.
 */
export function searchPackageShipsResources(summary: {
  extensions: number;
  prompts: number;
  skills: number;
  themes: number;
}): boolean {
  return (
    summary.extensions > 0 ||
    summary.prompts > 0 ||
    summary.skills > 0 ||
    summary.themes > 0
  );
}
