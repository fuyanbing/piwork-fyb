// biome-ignore-all lint/performance/noJsxPropsBind: one dialog with a few bound actions
"use client";

import { CheckCircle2Icon, CircleAlertIcon, Loader2Icon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  runSearchChannelTest,
  SearchSettingsRequestError,
  saveSearchSettings,
  useSearchSettings,
} from "@/hooks/use-search-settings";
import { buildSearchServicePatch } from "@/lib/admin/search-service-selection";
import {
  draftFromView,
  isSearchChannelDirty,
  type SearchChannelDraft,
} from "@/lib/admin/search-settings-draft";
import type {
  SearchChannelTestResult,
  SearchSettingsView,
} from "@/lib/admin/search-settings-view";
import { SearchServiceFields } from "./search-service-fields";

const REASON_KEYS: Record<string, string> = {
  channel_disabled: "reason.channel_disabled",
  credential_unavailable: "reason.credential_unavailable",
  provider_auth_rejected: "reason.provider_auth_rejected",
  provider_rate_limited: "reason.provider_rate_limited",
  provider_rejected: "reason.provider_rejected",
  provider_unavailable: "reason.provider_unavailable",
  search_endpoint_blocked: "reason.search_endpoint_blocked",
  search_timeout: "reason.search_timeout",
  search_unconfigured: "reason.search_unconfigured",
};
/** Policy rules the server can report, as text of the admin catalog. */
export const SEARCH_ISSUE_KEYS: Record<string, string> = {
  channel_in_use: "issue.channel_in_use",
  primary_unavailable: "issue.primary_unavailable",
};
type Feedback =
  | { issues: string[]; type: "invalidPolicy" }
  | { type: "conflict" | "failed" | "invalid" };
type TestOutcome =
  | SearchChannelTestResult
  | "conflict"
  | "failedRequest"
  | "rateLimited"
  | "unsaved";
/** The `value` of the submit button that started a save. */
type SaveIntent = "credential" | "enable" | "test";

function saveIntentOf(event: FormEvent<HTMLFormElement>): SaveIntent | null {
  const { submitter } = event.nativeEvent as SubmitEvent;
  const value = submitter instanceof HTMLButtonElement ? submitter.value : "";
  return value === "credential" || value === "enable" || value === "test"
    ? value
    : null;
}

/**
 * The dialog of one installed search service, opened from the Pi packages
 * page. It edits that service only: a replaced or cleared key, and on
 * request the choice of the selected service. The server remains the judge
 * of the policy. A key travels with the request and is never shown again.
 */
export function SearchServiceDialog({
  onClose,
  serviceId,
}: {
  onClose: () => void;
  serviceId: string;
}) {
  const t = useTranslations("admin.webSearch");
  const commonT = useTranslations("common");
  const locale = useLocale();
  const {
    data: view,
    error: loadError,
    isLoading,
    isValidating,
    mutate,
  } = useSearchSettings();
  const [edit, setEdit] = useState<SearchChannelDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [testing, setTesting] = useState(false);
  const [outcome, setOutcome] = useState<TestOutcome | null>(null);

  const service =
    view?.channels.find((entry) => entry.id === serviceId) ?? null;
  const savedEdit = useMemo(
    () => (view && service ? draftFromView(view).channels[service.id] : null),
    [service, view]
  );
  const draft = edit ?? savedEdit;
  const changed = Boolean(
    service && draft && isSearchChannelDirty(service, draft)
  );
  const locked = saving || testing;
  const selected = view?.policy?.primaryChannelId === serviceId;
  const active = Boolean(selected && view?.policy?.enabled);
  const anotherActive = Boolean(
    view?.policy?.enabled && view.policy.primaryChannelId && !selected
  );

  // A service missing right after its package was installed is usually not
  // in the cached view yet. Ask once more before reporting it as gone.
  const revalidated = useRef(false);
  useEffect(() => {
    if (view && !service && !isValidating && !revalidated.current) {
      revalidated.current = true;
      mutate().catch(() => undefined);
    }
  }, [isValidating, mutate, service, view]);

  const update = useCallback(
    (change: Partial<SearchChannelDraft>) => {
      const base =
        savedEdit ?? (view ? draftFromView(view).channels[serviceId] : null);
      if (!base) {
        return;
      }
      setEdit((prior) => ({ ...(prior ?? base), ...change }));
      setFeedback(null);
      setOutcome(null);
    },
    [savedEdit, serviceId, view]
  );
  const reasonOf = (code: string) => t(REASON_KEYS[code] ?? "reason.unknown");
  const reload = () => {
    setEdit(null);
    setFeedback(null);
    setOutcome(null);
    mutate().catch(() => undefined);
  };

  /** One real provider call on the service as it is saved in `source`. */
  const runTest = async (source: SearchSettingsView) => {
    const channel = source.channels.find((entry) => entry.id === serviceId);
    if (!channel) {
      return;
    }
    setTesting(true);
    try {
      const result = await runSearchChannelTest(channel.id, channel.revision);
      setOutcome(result);
      await mutate();
    } catch (error) {
      setOutcome(
        error instanceof SearchSettingsRequestError
          ? error.status === 409
            ? "conflict"
            : error.status === 429
              ? "rateLimited"
              : error.status === 404
                ? "unsaved"
                : "failedRequest"
          : "failedRequest"
      );
    } finally {
      setTesting(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const intent = saveIntentOf(event);
    if (!intent || !view || !service || !draft || locked) {
      return;
    }
    // Enabling needs a usable key. Say so here instead of waiting for the
    // policy check of the server.
    if (
      intent === "enable" &&
      !draft.replacement &&
      (service.credential.status !== "configured" || draft.clearCredential)
    ) {
      setFeedback({ issues: [t("credentialNeeded")], type: "invalidPolicy" });
      return;
    }
    const patch = buildSearchServicePatch(view, service.id, draft, intent);
    if (!patch) {
      if (intent === "enable") {
        onClose();
      }
      return;
    }
    setSaving(true);
    setFeedback(null);
    setOutcome(null);
    let next: SearchSettingsView;
    try {
      next = await saveSearchSettings(patch);
    } catch (error) {
      if (error instanceof SearchSettingsRequestError) {
        setFeedback(
          error.status === 409
            ? { type: "conflict" }
            : error.code === "search-settings:invalid-policy"
              ? {
                  issues: error.issues.map((issue) =>
                    t(SEARCH_ISSUE_KEYS[issue.code] ?? "invalidInput")
                  ),
                  type: "invalidPolicy",
                }
              : { type: error.status === 400 ? "invalid" : "failed" }
        );
      } else {
        setFeedback({ type: "failed" });
      }
      setSaving(false);
      return;
    }
    await mutate(next, false);
    setEdit(null);
    if (intent === "test") {
      // The dialog stays open: the diagnostic is reported below.
      await runTest(next);
    } else {
      toast.success(t("saved"));
      onClose();
    }
    setSaving(false);
  };

  const diagnostic = service?.diagnostic;
  const currentTest =
    outcome !== null &&
    typeof outcome !== "string" &&
    outcome.applied &&
    outcome.channelRevision === service?.revision
      ? outcome
      : undefined;
  const diagnosticStatus = currentTest?.status ?? diagnostic?.status;
  const passed =
    !changed &&
    service?.credential.status === "configured" &&
    service.access === "ready" &&
    diagnosticStatus === "passed";
  const statusText = service
    ? changed
      ? t("pendingConfiguration")
      : service.access === "ready"
        ? diagnosticStatus === "failed"
          ? t("connectionFailed", {
              reason: reasonOf(
                currentTest?.errorCode ??
                  diagnostic?.errorCode ??
                  "provider_unavailable"
              ),
            })
          : service.credential.status === "configured"
            ? diagnosticStatus === "passed"
              ? t("connectionPassed")
              : diagnosticStatus === "changed"
                ? t("connectionChanged")
                : t("connectionUntested")
            : t("credentialNeeded")
        : t("pluginNotReady")
    : "";
  const outcomeText = (value: TestOutcome) =>
    typeof value === "string"
      ? t(`testResult.${value}`)
      : value.applied
        ? t(`testResult.${value.status}`, {
            duration: value.durationMs,
            reason: value.errorCode ? reasonOf(value.errorCode) : "",
          })
        : t("testResult.stale");

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open && !locked) {
          onClose();
        }
      }}
      open
    >
      <DialogContent
        className="sm:max-w-lg"
        data-testid="search-service-dialog"
      >
        <DialogHeader>
          <DialogTitle>
            {service ? t("configureTitle", { name: service.name }) : t("title")}
          </DialogTitle>
          <DialogDescription>
            {service?.piPackage
              ? t("packageHost", { host: service.piPackage.host })
              : t("configureDescription")}
          </DialogDescription>
        </DialogHeader>
        {view && service && draft ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              submit(event).catch(() => undefined);
            }}
          >
            <SearchServiceFields
              changed={changed}
              channel={service}
              draft={draft}
              locked={locked}
              onChange={update}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-3">
              <p
                className="flex min-w-0 items-start gap-2 text-xs leading-5 text-muted-foreground"
                data-testid="search-service-status"
              >
                {passed ? (
                  <CheckCircle2Icon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-emerald-600"
                  />
                ) : (
                  <CircleAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                )}
                {statusText}
              </p>
              {!changed && service.revision > 0 ? (
                <Button
                  data-testid="search-service-test"
                  disabled={locked}
                  onClick={() => {
                    runTest(view).catch(() => undefined);
                  }}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {testing ? (
                    <Loader2Icon
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : null}
                  {t(testing ? "diagnostic.testing" : "test")}
                </Button>
              ) : null}
            </div>
            {outcome ? (
              <p
                className="text-sm leading-6"
                data-testid="search-test-outcome"
              >
                {outcomeText(outcome)}
              </p>
            ) : null}
            {diagnostic?.testedAt && !changed ? (
              <p className="text-xs text-muted-foreground">
                {t("lastTest", {
                  time: new Intl.DateTimeFormat(locale, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(diagnostic.testedAt)),
                })}
              </p>
            ) : null}
            <p className="text-xs leading-5 text-muted-foreground">
              {t("testActionHint")}
            </p>
            {feedback ? (
              <div className="space-y-2 text-sm text-destructive" role="alert">
                {feedback.type === "invalidPolicy" ? (
                  <>
                    <p>{t("invalidPolicy")}</p>
                    <ul className="list-disc pl-5">
                      {feedback.issues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>
                    {t(
                      feedback.type === "conflict"
                        ? "conflict"
                        : feedback.type === "invalid"
                          ? "invalidInput"
                          : "saveFailed"
                    )}
                  </p>
                )}
                {feedback.type === "conflict" ? (
                  <Button onClick={reload} type="button" variant="outline">
                    {t("reload")}
                  </Button>
                ) : null}
              </div>
            ) : null}
            <DialogFooter className="gap-2">
              <Button
                disabled={locked}
                onClick={onClose}
                type="button"
                variant="ghost"
              >
                {commonT("cancel")}
              </Button>
              {changed ? (
                <Button
                  disabled={locked}
                  id="search-save"
                  type="submit"
                  value="credential"
                >
                  {t(saving ? "saving" : "save")}
                </Button>
              ) : null}
              {active ? null : (
                <Button
                  data-testid="search-save-enable"
                  disabled={locked}
                  type="submit"
                  value="enable"
                >
                  {t(
                    saving
                      ? "saving"
                      : anotherActive
                        ? "switchToService"
                        : changed
                          ? "saveAndEnable"
                          : "enableService"
                  )}
                </Button>
              )}
              {changed ? (
                <Button
                  data-testid="search-save-test"
                  disabled={locked}
                  type="submit"
                  value="test"
                  variant="outline"
                >
                  {t("saveAndTest")}
                </Button>
              ) : null}
            </DialogFooter>
          </form>
        ) : loadError && !isLoading ? (
          <div className="flex items-center gap-3" role="alert">
            <p className="text-sm text-destructive">{t("loadFailed")}</p>
            <Button onClick={reload} size="sm" type="button" variant="outline">
              {t("retry")}
            </Button>
          </div>
        ) : view && !service ? (
          <p className="text-sm text-muted-foreground" role="status">
            {t("serviceUnavailable")}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground" role="status">
            {t("loading")}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
