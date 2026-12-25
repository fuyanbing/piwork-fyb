"use client";

import {
  GlobeIcon,
  PackageIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  type ChangeEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  SEARCH_ISSUE_KEYS,
  SearchServiceDialog,
} from "@/components/admin/search-service-dialog";
import { usePreferences } from "@/components/preferences-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  SearchSettingsRequestError,
  saveSearchSettings,
  useSearchSettings,
} from "@/hooks/use-search-settings";
import {
  buildSearchSwitchPatch,
  type SearchServiceState,
  searchServiceState,
  searchSwitchSummary,
} from "@/lib/admin/search-service-selection";
import type { SearchSettingsView } from "@/lib/admin/search-settings-view";
import { isBuiltinSource } from "@/lib/pi-packages/sources";

export type PiPackageResourceSummaryView = {
  webSearch?: { name: string };
  extensions: number;
  prompts: number;
  skills: number;
  themes: number;
};

export type PiPackageView = {
  id: string;
  installedSkills: string[];
  name: string;
  resourceSummary: PiPackageResourceSummaryView;
  source: string;
  system: boolean;
  version: string;
};

export type PiCatalogItemView = {
  displayName?: string;
  date: string;
  description: string;
  keywords: string[];
  links: { npm?: string; repository?: string };
  name: string;
  publisher: string;
  version: string;
};

const CATALOG_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
/** Mirrors the server limit; the server decides in any case. */
const MAX_PLUGIN_UPLOAD_BYTES = 256 * 1024;

async function requestJson(url: string, init?: RequestInit) {
  try {
    const response = await fetch(url, {
      ...init,
      // A form carries its own content type, boundary included.
      headers:
        init?.body instanceof FormData
          ? init?.headers
          : { "Content-Type": "application/json", ...init?.headers },
    });
    const body = (await response.json().catch(() => null)) as {
      detail?: string;
      error?: string;
    } | null;
    return response.ok
      ? { data: body }
      : {
          error: body?.error ?? "admin.somethingWentWrongTryAgainLater",
        };
  } catch {
    return { error: "admin.networkErrorTryAgainLater" };
  }
}

function InstalledPackageRow({
  onConfigure,
  onUninstallRequest,
  packageItem,
  serviceState,
}: {
  onConfigure: (packageItem: PiPackageView) => void;
  onUninstallRequest: (packageItem: PiPackageView) => void;
  packageItem: PiPackageView;
  /** Present for an installed search service. */
  serviceState: SearchServiceState | null;
}) {
  const { t } = usePreferences();
  const searchT = useTranslations("admin.webSearch");
  const { resourceSummary } = packageItem;
  const builtin = isBuiltinSource(packageItem.source);
  const handleConfigure = useCallback(
    () => onConfigure(packageItem),
    [onConfigure, packageItem]
  );
  const handleUninstall = useCallback(
    () => onUninstallRequest(packageItem),
    [onUninstallRequest, packageItem]
  );

  return (
    <li className="flex flex-col gap-3 border-b border-border px-4 py-4 last:border-b-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{packageItem.name}</span>
          {packageItem.version ? (
            <span className="font-mono text-[13px] text-muted-foreground">
              v{packageItem.version}
            </span>
          ) : null}
          {builtin ? (
            <Badge
              data-testid={`search-service-builtin-${packageItem.id}`}
              variant="secondary"
            >
              {t("piPackages.badgeBuiltin")}
            </Badge>
          ) : packageItem.system ? (
            <Badge variant="secondary">
              <ShieldCheckIcon data-icon="inline-start" />
              {t("piPackages.badgeSystem")}
            </Badge>
          ) : null}
          {resourceSummary.webSearch ? (
            <Badge variant="outline">
              {t("piPackages.searchBadge")} · {resourceSummary.webSearch.name}
            </Badge>
          ) : null}
          {serviceState ? (
            <Badge
              data-testid={`search-service-state-${packageItem.id}`}
              variant={
                serviceState === "attention"
                  ? "destructive"
                  : serviceState === "active"
                    ? "secondary"
                    : "outline"
              }
            >
              {searchT(`serviceState.${serviceState}`)}
            </Badge>
          ) : null}
          {packageItem.installedSkills.length > 0 ||
          !resourceSummary.webSearch ? (
            <Badge variant="outline">
              {t("piPackages.badgeSkillsCount", {
                count: packageItem.installedSkills.length,
              })}
            </Badge>
          ) : null}
          {resourceSummary.extensions > 0 ? (
            <Badge className="text-muted-foreground" variant="outline">
              {t("piPackages.badgeExtensions", {
                count: resourceSummary.extensions,
              })}
            </Badge>
          ) : null}
        </div>
        <p className="mt-1 truncate font-mono text-[12px] text-muted-foreground">
          {packageItem.source}
        </p>
        {builtin ? (
          <p className="mt-1 text-[13px] text-muted-foreground">
            {t("piPackages.builtinNote")}
          </p>
        ) : packageItem.system ? (
          <p className="mt-1 text-[13px] text-muted-foreground">
            {t("piPackages.systemNote")}
          </p>
        ) : null}
        {packageItem.installedSkills.length > 0 ? (
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {t("piPackages.skillsLabel")}:{" "}
            <span className="font-mono">
              {packageItem.installedSkills.join(", ")}
            </span>
          </p>
        ) : null}
      </div>
      <div className="shrink-0 sm:pl-4">
        {resourceSummary.webSearch ? (
          <Button
            className="mr-3"
            data-testid={`search-configure-${packageItem.id}`}
            onClick={handleConfigure}
            variant="outline"
          >
            {t("piPackages.configureSearch")}
          </Button>
        ) : null}
        {packageItem.system ? null : (
          <Button onClick={handleUninstall} variant="ghost">
            <Trash2Icon data-icon="inline-start" />
            {t("piPackages.uninstall")}
          </Button>
        )}
      </div>
    </li>
  );
}

/** Switch and status of web search, at the top of the search tab. */
function SearchOverview({
  error,
  onReload,
  onSwitch,
  switching,
  view,
}: {
  error: unknown;
  onReload: () => void;
  onSwitch: (enabled: boolean) => void;
  switching: boolean;
  view: SearchSettingsView | undefined;
}) {
  const t = useTranslations("admin.webSearch");
  const summary = view ? searchSwitchSummary(view) : null;
  const empty = Boolean(view && view.channels.length === 0);
  const hint = view
    ? empty
      ? t("noServices")
      : summary?.enabled
        ? summary.state === "ready"
          ? t("headerActive", { name: summary.serviceName ?? "" })
          : t("headerAttention")
        : t("disabledHint")
    : t("loading");
  return (
    <div
      className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-border bg-card px-4 py-4"
      data-testid="search-overview"
    >
      <div className="flex min-w-0 items-start gap-3">
        <GlobeIcon
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-muted-foreground"
        />
        <div className="min-w-0">
          <label className="text-sm font-medium" htmlFor="search-enabled">
            {t("title")}
          </label>
          {error && !view ? (
            // The switch stays in place, disabled: the admin sees the control
            // and why it cannot be used yet.
            <div
              className="mt-1 flex flex-wrap items-center gap-3"
              role="alert"
            >
              <p className="text-xs leading-5 text-destructive">
                {t("loadFailed")}
              </p>
              <Button
                onClick={onReload}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("retry")}
              </Button>
            </div>
          ) : (
            <p
              className="mt-1 text-xs leading-5 text-muted-foreground"
              data-testid="search-overview-hint"
            >
              {hint}
            </p>
          )}
        </div>
      </div>
      <Switch
        checked={summary?.enabled ?? false}
        disabled={switching || !view || empty}
        id="search-enabled"
        onCheckedChange={onSwitch}
      />
    </div>
  );
}

function CatalogCard({
  installed,
  onInstallRequest,
  item,
}: {
  installed: boolean;
  item: PiCatalogItemView;
  onInstallRequest: (item: PiCatalogItemView) => void;
}) {
  const { t } = usePreferences();
  const handleInstall = useCallback(
    () => onInstallRequest(item),
    [item, onInstallRequest]
  );

  return (
    <div className="flex flex-col rounded-[14px] border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {item.displayName ?? item.name}
          </p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            {item.version ? `v${item.version}` : ""}
            {item.publisher ? ` · ${item.publisher}` : ""}
          </p>
        </div>
        <Button
          disabled={installed}
          onClick={handleInstall}
          size="sm"
          variant={installed ? "outline" : "default"}
        >
          {installed ? t("piPackages.installedLabel") : t("piPackages.install")}
        </Button>
      </div>
      <p className="mt-2 line-clamp-3 min-h-10 text-[13px] text-muted-foreground">
        {item.description}
      </p>
      {item.keywords.includes("piwork-web-search") ? (
        <div className="mt-2 flex items-center justify-between gap-2">
          <Badge variant="outline">{t("piPackages.searchBadge")}</Badge>
          <a
            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
            href={`https://www.npmjs.com/package/${item.name}`}
            rel="noopener noreferrer"
            target="_blank"
          >
            {t("piPackages.details")} ↗
          </a>
        </div>
      ) : null}
    </div>
  );
}

export function PiPackagesPage({
  initialPackages,
  searchOnly = false,
}: {
  searchOnly?: boolean;
  initialPackages: PiPackageView[];
}) {
  const { t } = usePreferences();
  const searchT = useTranslations("admin.webSearch");
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const endpoint = `${basePath}/api/admin/pi-packages`;
  const catalogEndpoint = `${endpoint}/catalog`;

  const [packages, setPackages] = useState(initialPackages);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<PiCatalogItemView[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [customSource, setCustomSource] = useState("");
  const [installTarget, setInstallTarget] = useState<{
    name: string;
    source: string;
  } | null>(null);
  const [installing, setInstalling] = useState(false);
  const [uninstallTarget, setUninstallTarget] = useState<PiPackageView | null>(
    null
  );
  const [uninstalling, setUninstalling] = useState(false);
  const [configuring, setConfiguring] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const uploadInput = useRef<HTMLInputElement>(null);

  const installedNames = useMemo(
    () => new Set(packages.map((packageItem) => packageItem.name)),
    [packages]
  );

  // Web search is configured on this page. Its settings are read when the
  // search tab is open or a search package is installed.
  const searchInstalled = packages.some((packageItem) =>
    Boolean(packageItem.resourceSummary.webSearch)
  );
  const {
    data: searchView,
    error: searchError,
    mutate: mutateSearch,
  } = useSearchSettings(searchOnly || searchInstalled || configuring !== null);
  const searchStates = useMemo(() => {
    const states = new Map<string, SearchServiceState>();
    for (const channel of searchView?.channels ?? []) {
      states.set(
        channel.id,
        searchServiceState(channel, searchView?.policy ?? null)
      );
    }
    return states;
  }, [searchView]);

  const handleConfigure = useCallback(
    (packageItem: PiPackageView) => setConfiguring(packageItem.id),
    []
  );
  const closeConfigure = useCallback(() => setConfiguring(null), []);
  const reloadSearch = useCallback(() => {
    mutateSearch().catch(() => undefined);
  }, [mutateSearch]);
  const handleSearchSwitch = useCallback(
    async (enabled: boolean) => {
      if (!searchView) {
        return;
      }
      const patch = buildSearchSwitchPatch(searchView, enabled);
      if (!patch) {
        return;
      }
      setSwitching(true);
      try {
        const next = await saveSearchSettings(patch);
        await mutateSearch(next, false);
      } catch (error) {
        // The switch shows the saved policy again, so the admin sees what is
        // really in effect instead of a change that was not accepted.
        if (
          error instanceof SearchSettingsRequestError &&
          error.code === "search-settings:invalid-policy"
        ) {
          toast.error(
            error.issues
              .map((issue) =>
                searchT(SEARCH_ISSUE_KEYS[issue.code] ?? "invalidInput")
              )
              .join(" ")
          );
        } else {
          toast.error(
            searchT(
              error instanceof SearchSettingsRequestError &&
                error.status === 409
                ? "conflict"
                : "saveFailed"
            )
          );
        }
        await mutateSearch().catch(() => undefined);
      } finally {
        setSwitching(false);
      }
    },
    [mutateSearch, searchT, searchView]
  );

  const refresh = useCallback(async () => {
    const result = await requestJson(endpoint);
    if ("error" in result && result.error) {
      toast.error(t(result.error));
      return;
    }
    const data = result.data as {
      packages?: PiPackageView[];
    } | null;
    setPackages(data?.packages ?? []);
  }, [endpoint, t]);

  const loadCatalog = useCallback(
    async (searchQuery: string, nextOffset: number, replace: boolean) => {
      if (replace) {
        setCatalogLoading(true);
      }
      setCatalogError(null);
      const result = await requestJson(
        `${catalogEndpoint}?q=${encodeURIComponent(searchQuery)}&offset=${nextOffset}${searchOnly ? "&capability=web-search" : ""}`
      );
      if ("error" in result && result.error) {
        setCatalogError(result.error);
      } else {
        const data = result.data as {
          items?: PiCatalogItemView[];
          total?: number;
        } | null;
        setItems((current) =>
          replace ? (data?.items ?? []) : [...current, ...(data?.items ?? [])]
        );
        setTotal(data?.total ?? 0);
        setOffset(nextOffset);
      }
      setCatalogLoading(false);
    },
    [catalogEndpoint, searchOnly]
  );

  // 防抖搜索:输入停顿 300ms 后重查目录首页
  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog(query, 0, true).catch(() => undefined);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [loadCatalog, query]);

  const handleQueryChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setQuery(event.currentTarget.value),
    []
  );

  const handleRetryCatalog = useCallback(() => {
    loadCatalog(query, 0, true).catch(() => undefined);
  }, [loadCatalog, query]);

  const handleLoadMore = useCallback(() => {
    loadCatalog(query, offset + CATALOG_PAGE_SIZE, false).catch(
      () => undefined
    );
  }, [loadCatalog, offset, query]);

  const handleInstallSource = useCallback((source: string, name: string) => {
    setInstallTarget({ name, source });
  }, []);

  const handleCustomSourceChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setCustomSource(event.currentTarget.value),
    []
  );

  const handleCustomSourceSubmit = useCallback(() => {
    const source = customSource.trim();
    if (!source) {
      toast.error(t("piPackages.sourceRequired"));
      return;
    }
    const name = source.startsWith("npm:")
      ? source.slice("npm:".length)
      : source;
    handleInstallSource(source, name);
  }, [customSource, handleInstallSource, t]);

  // 目录卡安装:钉住卡片展示的版本,避免安装到更新的版本
  const handleCatalogInstall = useCallback(
    (item: PiCatalogItemView) => {
      handleInstallSource(
        item.version ? `npm:${item.name}@${item.version}` : `npm:${item.name}`,
        item.name
      );
    },
    [handleInstallSource]
  );

  const handleUploadFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.currentTarget.files?.[0] ?? null;
      if (file && !file.name.toLocaleLowerCase().endsWith(".zip")) {
        toast.error(t("piPackages.uploadNotZip"));
        event.currentTarget.value = "";
        setUploadFile(null);
        return;
      }
      if (file && file.size > MAX_PLUGIN_UPLOAD_BYTES) {
        toast.error(
          t("piPackages.uploadTooLarge", {
            kb: MAX_PLUGIN_UPLOAD_BYTES / 1024,
          })
        );
        event.currentTarget.value = "";
        setUploadFile(null);
        return;
      }
      setUploadFile(file);
    },
    [t]
  );

  // 上传搜索插件:包只含接口声明,服务端校验通过后成为一个可配置的服务
  const handleConfirmUpload = useCallback(async () => {
    if (!uploadFile) {
      return;
    }
    setUploading(true);
    const body = new FormData();
    body.append("file", uploadFile);
    const result = await requestJson(`${endpoint}/upload`, {
      body,
      method: "POST",
    });
    if ("error" in result && result.error) {
      toast.error(t(result.error));
    } else {
      const data = result.data as {
        id?: string;
        resourceSummary?: PiPackageResourceSummaryView;
      } | null;
      toast.success(
        t("piPackages.searchInstalled", {
          name: data?.resourceSummary?.webSearch?.name ?? uploadFile.name,
        })
      );
      setUploadOpen(false);
      setUploadFile(null);
      await refresh();
      if (data?.id) {
        await mutateSearch().catch(() => undefined);
        setConfiguring(data.id);
      }
    }
    setUploading(false);
  }, [endpoint, mutateSearch, refresh, t, uploadFile]);

  const handleUploadDialogOpenChange = useCallback(
    (open: boolean) => {
      if (uploading) {
        return;
      }
      setUploadOpen(open);
      if (!open) {
        setUploadFile(null);
      }
    },
    [uploading]
  );

  const closeUpload = useCallback(
    () => handleUploadDialogOpenChange(false),
    [handleUploadDialogOpenChange]
  );

  const openUpload = useCallback(
    () => handleUploadDialogOpenChange(true),
    [handleUploadDialogOpenChange]
  );

  // Opens the file chooser from the button that stands in for the native control.
  const openFileChooser = useCallback(() => uploadInput.current?.click(), []);

  const handleConfirmInstall = useCallback(async () => {
    if (!installTarget) {
      return;
    }
    setInstalling(true);
    const result = await requestJson(endpoint, {
      body: JSON.stringify({
        capability: searchOnly ? "web-search" : undefined,
        source: installTarget.source,
      }),
      method: "POST",
    });
    if ("error" in result && result.error) {
      toast.error(t(result.error));
    } else {
      const data = result.data as {
        resourceSummary?: PiPackageResourceSummaryView;
        id?: string;
        installedSkills?: string[];
        name?: string;
        skippedSkills?: Array<{ name: string }>;
      } | null;
      toast.success(
        data?.resourceSummary?.webSearch
          ? t("piPackages.searchInstalled", {
              name: data.resourceSummary.webSearch.name,
            })
          : t("piPackages.installSuccess", {
              count: data?.installedSkills?.length ?? 0,
              name: data?.name ?? installTarget.name,
            })
      );
      if ((data?.skippedSkills?.length ?? 0) > 0) {
        toast.info(
          t("piPackages.installSkipped", {
            count: data?.skippedSkills?.length ?? 0,
          })
        );
      }
      setInstallTarget(null);
      setCustomSource("");
      await refresh();
      if (data?.resourceSummary?.webSearch && data.id) {
        // A search service is configured where it was installed. The dialog
        // reads the service list itself, so the new installation is in it.
        if (searchOnly || searchInstalled) {
          await mutateSearch().catch(() => undefined);
        }
        setConfiguring(data.id);
      }
    }
    setInstalling(false);
  }, [
    endpoint,
    installTarget,
    mutateSearch,
    refresh,
    searchInstalled,
    searchOnly,
    t,
  ]);

  const handleCancelInstall = useCallback(() => setInstallTarget(null), []);

  const handleInstallDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open && !installing) {
        setInstallTarget(null);
      }
    },
    [installing]
  );

  const handleUninstallRequest = useCallback(
    (packageItem: PiPackageView) => setUninstallTarget(packageItem),
    []
  );

  const handleConfirmUninstall = useCallback(async () => {
    if (!uninstallTarget) {
      return;
    }
    setUninstalling(true);
    const result = await requestJson(endpoint, {
      body: JSON.stringify({ source: uninstallTarget.source }),
      method: "DELETE",
    });
    if ("error" in result && result.error) {
      toast.error(t(result.error));
    } else {
      const data = result.data as { removedSkills?: string[] } | null;
      toast.success(
        t("piPackages.uninstallSuccess", {
          name: uninstallTarget.name,
          skills: data?.removedSkills?.length ?? 0,
        })
      );
      setUninstallTarget(null);
      await refresh();
      // The service is gone from the settings view as well.
      await mutateSearch().catch(() => undefined);
    }
    setUninstalling(false);
  }, [endpoint, mutateSearch, refresh, t, uninstallTarget]);

  const handleUninstallDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open && !uninstalling) {
        setUninstallTarget(null);
      }
    },
    [uninstalling]
  );

  const handleConfirmInstallClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      handleConfirmInstall();
    },
    [handleConfirmInstall]
  );

  const handleConfirmUninstallClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      handleConfirmUninstall();
    },
    [handleConfirmUninstall]
  );

  // 内置搜索服务只在联网搜索页签管理;全部页签展示其余插件
  const visiblePackages = searchOnly
    ? packages.filter((pkg) => pkg.resourceSummary.webSearch)
    : packages.filter((pkg) => !isBuiltinSource(pkg.source));
  return (
    <section className="min-w-0">
      <div className="mx-auto min-w-0 max-w-[960px]">
        <header>
          <h1 className="text-2xl font-semibold tracking-[-0.025em]">
            {t("admin.piPluginsTitle")}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("admin.piPluginsDescription")}
          </p>
        </header>

        <p className="mt-4 rounded-[14px] border border-border bg-card px-5 py-3.5 text-[13px] text-muted-foreground">
          {t("piPackages.extensionSecurityNote")}
        </p>

        <nav className="mt-5 flex gap-1 text-sm">
          <Link
            aria-current={searchOnly ? undefined : "page"}
            className={`rounded-lg px-3 py-1.5 ${searchOnly ? "text-muted-foreground hover:bg-muted" : "bg-muted font-medium"}`}
            href="/admin/tools?view=pi-plugins"
          >
            {t("piPackages.all")}
          </Link>
          <Link
            aria-current={searchOnly ? "page" : undefined}
            className={`rounded-lg px-3 py-1.5 ${searchOnly ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted"}`}
            href="/admin/tools?view=pi-plugins&capability=web-search"
          >
            {t("piPackages.searchBadge")}
          </Link>
        </nav>
        {searchOnly ? (
          <SearchOverview
            error={searchError}
            onReload={reloadSearch}
            onSwitch={handleSearchSwitch}
            switching={switching}
            view={searchView}
          />
        ) : null}
        <div className="mt-6 overflow-hidden rounded-[14px] border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-medium">
              {t(
                searchOnly
                  ? "piPackages.searchServicesTitle"
                  : "piPackages.installedTitle"
              )}
            </h2>
          </div>
          {visiblePackages.length > 0 ? (
            <ul>
              {visiblePackages.map((packageItem) => (
                <InstalledPackageRow
                  key={packageItem.id}
                  onConfigure={handleConfigure}
                  onUninstallRequest={handleUninstallRequest}
                  packageItem={packageItem}
                  serviceState={
                    packageItem.resourceSummary.webSearch
                      ? (searchStates.get(packageItem.id) ?? null)
                      : null
                  }
                />
              ))}
            </ul>
          ) : (
            <div className="px-6 py-12 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-xl border border-border bg-muted/40 text-muted-foreground">
                <PackageIcon className="size-5" />
              </span>
              <p className="mt-4 text-sm font-medium">
                {searchOnly
                  ? searchT("noServices")
                  : t("piPackages.installedEmptyTitle")}
              </p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                {t(
                  searchOnly
                    ? "piPackages.searchHint"
                    : "piPackages.installedEmptyDescription"
                )}
              </p>
            </div>
          )}
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-medium">
            {t("piPackages.discoverTitle")}
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {t(
              searchOnly
                ? "piPackages.searchDiscoverDescription"
                : "piPackages.discoverDescription"
            )}
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label={t("piPackages.searchPlaceholder")}
                className="pl-9"
                onChange={handleQueryChange}
                placeholder={t("piPackages.searchPlaceholder")}
                type="search"
                value={query}
              />
            </div>
            <Input
              aria-label={t("piPackages.installSourcePlaceholder")}
              className="sm:w-72"
              onChange={handleCustomSourceChange}
              placeholder={t("piPackages.installSourcePlaceholder")}
              value={customSource}
            />
            <Button onClick={handleCustomSourceSubmit} variant="outline">
              {t("piPackages.installFromSource")}
            </Button>
            {searchOnly ? (
              <Button
                data-testid="search-upload-open"
                onClick={openUpload}
                variant="outline"
              >
                <UploadIcon data-icon="inline-start" />
                {t("piPackages.uploadSearch")}
              </Button>
            ) : null}
          </div>

          {!catalogError && !catalogLoading && items.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <CatalogCard
                  installed={installedNames.has(item.name)}
                  item={item}
                  key={`npm:${item.name}`}
                  onInstallRequest={handleCatalogInstall}
                />
              ))}
            </div>
          ) : null}
          {catalogError ? (
            <div className="mt-4 flex flex-col gap-3 rounded-[14px] border border-border bg-card px-5 py-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
              <p className="text-sm text-muted-foreground">{t(catalogError)}</p>
              <Button onClick={handleRetryCatalog} variant="outline">
                <RefreshCwIcon data-icon="inline-start" />
                {t("piPackages.retryCatalog")}
              </Button>
            </div>
          ) : catalogLoading ? (
            <div className="mt-4 flex items-center gap-3 rounded-[14px] border border-border bg-card px-5 py-8 text-sm text-muted-foreground">
              <Spinner />
              {t("piPackages.catalogLoading")}
            </div>
          ) : offset + CATALOG_PAGE_SIZE < total ? (
            <div className="mt-4 flex justify-center">
              <Button onClick={handleLoadMore} variant="outline">
                {t("piPackages.loadMore")}
              </Button>
            </div>
          ) : items.length ? null : (
            <div className="mt-4 rounded-[14px] border border-border bg-card px-6 py-12 text-center">
              <p className="text-sm text-muted-foreground">
                {t("piPackages.noResults")}
              </p>
            </div>
          )}
        </div>
      </div>

      {configuring ? (
        <SearchServiceDialog
          key={configuring}
          onClose={closeConfigure}
          serviceId={configuring}
        />
      ) : null}

      <Dialog
        onOpenChange={handleInstallDialogOpenChange}
        open={Boolean(installTarget)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {t("piPackages.installDialogTitle", {
                name: installTarget?.name ?? "",
              })}
            </DialogTitle>
            <DialogDescription>
              {t("piPackages.installDialogDescription")}
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-[10px] bg-muted/50 px-3 py-2.5 font-mono text-[13px] text-muted-foreground">
            {installTarget?.source}
          </p>
          <DialogFooter>
            <Button
              disabled={installing}
              onClick={handleCancelInstall}
              variant="outline"
            >
              {t("common.cancel")}
            </Button>
            <Button disabled={installing} onClick={handleConfirmInstallClick}>
              {installing ? <Spinner /> : null}
              {installing
                ? t("piPackages.installing")
                : t("piPackages.installConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog onOpenChange={handleUploadDialogOpenChange} open={uploadOpen}>
        <DialogContent
          className="sm:max-w-md"
          data-testid="search-upload-dialog"
        >
          <DialogHeader>
            <DialogTitle>{t("piPackages.uploadDialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("piPackages.uploadDialogDescription")}
            </DialogDescription>
          </DialogHeader>
          {/* The native control stays out of sight: its wording follows the
              browser, not the language of the interface. */}
          <input
            accept=".zip,application/zip"
            aria-label={t("piPackages.uploadChooseFile")}
            className="sr-only"
            data-testid="search-upload-input"
            onChange={handleUploadFileChange}
            ref={uploadInput}
            type="file"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={openFileChooser} type="button" variant="outline">
              <UploadIcon data-icon="inline-start" />
              {t("piPackages.uploadChooseFile")}
            </Button>
            {uploadFile ? (
              <p
                className="min-w-0 truncate font-mono text-[13px] text-muted-foreground"
                data-testid="search-upload-file"
              >
                {uploadFile.name}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              disabled={uploading}
              onClick={closeUpload}
              variant="outline"
            >
              {t("common.cancel")}
            </Button>
            <Button
              data-testid="search-upload-confirm"
              disabled={uploading || !uploadFile}
              onClick={handleConfirmUpload}
            >
              {uploading ? <Spinner /> : null}
              {uploading
                ? t("piPackages.uploading")
                : t("piPackages.uploadConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        onOpenChange={handleUninstallDialogOpenChange}
        open={Boolean(uninstallTarget)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("piPackages.uninstallDialogTitle", {
                name: uninstallTarget?.name ?? "",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {uninstallTarget?.resourceSummary.webSearch
                ? t("piPackages.removeSearch", {
                    name: uninstallTarget.resourceSummary.webSearch.name,
                  })
                : t("piPackages.uninstallDialogDescription", {
                    count: uninstallTarget?.installedSkills.length ?? 0,
                    name: uninstallTarget?.name ?? "",
                  })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={uninstalling}>
              {t("common.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={uninstalling}
              onClick={handleConfirmUninstallClick}
            >
              {uninstalling ? <Spinner /> : null}
              {uninstalling
                ? t("piPackages.uninstalling")
                : t("piPackages.uninstall")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
