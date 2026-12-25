// biome-ignore-all lint/performance/noJsxPropsBind: small credential form with bound field actions
"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SearchChannelDraft } from "@/lib/admin/search-settings-draft";
import type { SearchChannelView } from "@/lib/admin/search-settings-view";

/** The credential of one search service: a dedicated API key, never a reference. */
export function SearchServiceFields({
  channel,
  changed,
  draft,
  locked,
  onChange,
}: {
  channel: SearchChannelView;
  changed: boolean;
  draft: SearchChannelDraft;
  locked: boolean;
  onChange: (change: Partial<SearchChannelDraft>) => void;
}) {
  const t = useTranslations("admin.webSearch");

  const prefix = `search-channel-${channel.id}`;
  const needsKey =
    channel.credential.status !== "configured" || draft.clearCredential;
  return (
    <div className="space-y-4" id={`${prefix}-panel`}>
      <Field>
        <FieldLabel htmlFor={`${prefix}-key`}>{t("apiKey")}</FieldLabel>
        <Input
          autoComplete="new-password"
          data-1p-ignore
          disabled={locked}
          id={`${prefix}-key`}
          name={`${prefix}-api-key`}
          onChange={(event) =>
            onChange({
              clearCredential: false,
              replacement: event.currentTarget.value,
            })
          }
          placeholder={needsKey ? t("apiKeyNew") : t("apiKeyKeep")}
          type="password"
          value={draft.replacement}
        />
        <FieldDescription>
          {draft.clearCredential ? t("clearCredentialHint") : t("apiKeyHint")}
        </FieldDescription>
      </Field>
      {channel.registrationUrl ? (
        <a
          className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
          href={channel.registrationUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          {t("registerApiKey", { service: channel.name })}
          <ExternalLinkIcon aria-hidden="true" className="size-3" />
        </a>
      ) : null}
      <details className="rounded-lg border border-border px-3 py-2 text-xs">
        <summary className="cursor-pointer py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {t("serviceDetails")}
        </summary>
        <div className="space-y-3 pt-3 text-muted-foreground">
          {changed ? (
            <p>{t("capabilitiesAfterSave")}</p>
          ) : (
            <ul className="list-disc space-y-1 pl-4 leading-5">
              <li>
                {t("capability.maxQueryLength", {
                  limit: channel.capabilities.maxQueryLength,
                })}
              </li>
              <li>{t(`capability.recency.${channel.capabilities.recency}`)}</li>
              <li>
                {t(
                  channel.capabilities.hasPublishedDates
                    ? "capability.publishedDates.yes"
                    : "capability.publishedDates.no"
                )}
              </li>
            </ul>
          )}
          {channel.credential.status === "configured" ? (
            <Button
              disabled={locked}
              onClick={() =>
                onChange({
                  clearCredential: !draft.clearCredential,
                  replacement: "",
                })
              }
              size="sm"
              type="button"
              variant="ghost"
            >
              {t(draft.clearCredential ? "undoClear" : "clearCredential")}
            </Button>
          ) : null}
        </div>
      </details>
    </div>
  );
}
