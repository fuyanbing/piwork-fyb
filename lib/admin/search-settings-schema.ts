import { z } from "zod";
import type { SearchAdapterType } from "@/lib/search/adapter-types";

/**
 * Request contracts of the search settings API (design doc §7.2). Kept apart
 * from the admin service so they stay pure: they import no database client,
 * no adapter and no plugin host. The responses they answer with live in
 * search-settings-view, which also loads in the browser.
 */

const MAX_API_KEY_LENGTH = 512;
/** A search service is one installed Pi package, identified by its installation record. */
const searchServiceIdSchema = z.uuid();
function knownPublicConfig(_id: string, config: Record<string, unknown>) {
  return Object.keys(config).length === 0;
}

export const searchSettingsPatchSchema = z
  .object({
    /** Channels left out of the request keep their saved rows. */
    channels: z
      .array(
        z
          .object({
            /** `replace` is the only action that may carry a new secret. */
            credential: z.discriminatedUnion("action", [
              z.object({ action: z.literal("keep") }).strict(),
              z.object({ action: z.literal("clear") }).strict(),
              z
                .object({
                  action: z.literal("replace"),
                  // A pasted key may keep surrounding whitespace; it is removed
                  // once, here. Whitespace inside a key is an input error.
                  apiKey: z
                    .string()
                    .transform((value) => value.trim())
                    .pipe(
                      z.string().min(1).max(MAX_API_KEY_LENGTH).regex(/^\S+$/u)
                    ),
                })
                .strict(),
            ]),
            credentialRef: z.string().uuid().nullable(),
            credentialSource: z.literal("dedicated"),
            enabled: z.boolean(),
            id: searchServiceIdSchema,
            publicConfig: z.record(z.string(), z.unknown()),
          })
          .strict()
      )
      .max(100),
    expectedRevision: z.number().int().min(0),
    settings: z
      .object({
        enabled: z.boolean(),
        primaryChannelId: searchServiceIdSchema.nullable(),
      })
      .strict(),
  })
  .strict()
  .superRefine((body, context) => {
    const seen = new Set<SearchAdapterType>();
    body.channels.forEach((channel, index) => {
      const path = ["channels", index] as const;
      if (seen.has(channel.id)) {
        context.addIssue({
          code: "custom",
          message: "duplicate channel",
          path: [...path, "id"],
        });
      }
      seen.add(channel.id);
      if (!knownPublicConfig(channel.id, channel.publicConfig)) {
        context.addIssue({
          code: "custom",
          message: "unsupported public configuration",
          path: [...path, "publicConfig"],
        });
      }
      // The two credential sources are mutually exclusive: a referenced
      // installation lends its own key, so there is nothing to replace or clear.
      const contradictsSource = channel.credentialRef !== null;
      if (contradictsSource) {
        context.addIssue({
          code: "custom",
          message: "credential source contradicts the request",
          path: [...path, "credentialSource"],
        });
      }
    });
  });

export type SearchSettingsPatch = z.infer<typeof searchSettingsPatchSchema>;

/** Path parameter of the diagnostic endpoint: one service ID, checked against the registry by the admin service. */
export const searchChannelIdSchema = searchServiceIdSchema;

/** Body of the diagnostic endpoint. */
export const searchChannelTestBodySchema = z
  .object({
    /** The channel revision the administrator is looking at. */
    expectedRevision: z.number().int().min(0),
  })
  .strict();
