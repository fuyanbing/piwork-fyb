"use client";

import { CheckCircle2Icon, CircleAlertIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { WebSearchData } from "@/lib/search/protocol";

/** Keep the outcome visible after transient tool progress disappears. */
export function MessageWebSearch({ search }: { search: WebSearchData }) {
  const t = useTranslations("chat.webSearch");
  const Icon =
    search.status === "failed"
      ? CircleAlertIcon
      : search.status === "empty"
        ? SearchIcon
        : CheckCircle2Icon;
  return (
    <div
      className="not-prose flex min-w-0 items-start gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs leading-5 text-muted-foreground"
      data-testid="web-search-outcome"
      role="status"
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        <p className="font-medium text-foreground">
          {t(search.status, { count: search.sourceCount })}
        </p>
        {search.status === "completed" ? null : (
          <p>{t(`${search.status}Hint`)}</p>
        )}
      </div>
    </div>
  );
}
