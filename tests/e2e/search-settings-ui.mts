// Isolated UI contract of web search on the Pi packages page: no real identity,
// database, provider or global settings mutation. The service that ships with
// piwork is configured, enabled, tested, switched and turned off on this page,
// and a further provider is added by uploading its plugin.
// Set PIWORK_SEARCH_SETTINGS_SCREENSHOT_DIR to keep pictures at key steps.
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, type Page } from "@playwright/test";
import tailwindcss from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";
import {
  SEARCHAPI,
  SEARCHAPI_PACKAGE,
  TAVILY,
  TAVILY_PACKAGE,
} from "../support/search-packages-fixtures";

const SECRET = "sk-ui-secret-not-for-the-dom";
const PACKAGES = {
  [SEARCHAPI]: SEARCHAPI_PACKAGE,
  [TAVILY]: TAVILY_PACKAGE,
};

const CAPABILITIES = {
  searchapi: {
    expandsBracketedQuery: false,
    hasPublishedDates: false,
    internalRetry: "none",
    maxExternalRequests: 1,
    maxQueryLength: 500,
    recency: "unsupported",
    timeoutMs: 12_000,
  },
  tavily: {
    expandsBracketedQuery: false,
    hasPublishedDates: true,
    internalRetry: "none",
    maxExternalRequests: 1,
    maxQueryLength: 500,
    recency: "strict",
    timeoutMs: 12_000,
  },
};

/** One installed search service as the settings endpoint reports it. */
function service(id: string, overrides: Record<string, unknown> = {}) {
  const tavily = id === TAVILY;
  return {
    access: "ready",
    capabilities: tavily ? CAPABILITIES.tavily : CAPABILITIES.searchapi,
    credential: { ref: null, source: "dedicated", status: "missing" },
    diagnostic: {
      durationMs: null,
      errorCode: null,
      status: "untested",
      testedAt: null,
    },
    enabled: true,
    id,
    modelCredential: false,
    name: tavily ? "Tavily" : "Google (SearchApi)",
    piPackage: {
      host: tavily ? "api.tavily.com" : "www.searchapi.io",
      id: `package-${id}`,
    },
    publicConfig: {},
    reason: "credential_unavailable",
    registrationUrl: tavily
      ? "https://app.tavily.com/"
      : "https://www.searchapi.io/",
    revision: 0,
    valid: false,
    ...overrides,
  };
}

/** The same service after its key was saved. */
const configured = () => ({
  credential: { ref: null, source: "dedicated", status: "configured" },
  reason: null,
  revision: 1,
  valid: true,
});

/** Before the first save: the built-in service is listed, with no key and search off. */
const BUILTIN_VIEW = {
  channels: [service(SEARCHAPI)],
  credentialRefs: [],
  policy: null,
  revision: 0,
  status: "disabled",
  updatedAt: null,
};

const dir = await mkdtemp(join(tmpdir(), "search-settings-ui-"));
const server = createServer(async (request, response) => {
  const file =
    request.url === "/preview.js"
      ? "preview.js"
      : request.url === "/preview.css"
        ? "preview.css"
        : "index.html";
  response.setHeader(
    "content-type",
    file.endsWith("js")
      ? "text/javascript"
      : file.endsWith("css")
        ? "text/css"
        : "text/html"
  );
  response.end(await readFile(join(dir, file)));
});
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
let view: unknown = BUILTIN_VIEW;
let loadFails = 1;
const patches: unknown[] = [];
let patchStatus = 200;
let testStatus = 200;
let testResult: unknown = {
  applied: true,
  channelRevision: 1,
  durationMs: 1200,
  errorCode: "provider_auth_rejected",
  provider: null,
  status: "failed",
};
let tests = 0;
let uploadStatus = 400;
/** What reached the upload endpoint: the browser does not read the package. */
const uploads: { contentType: string; name: string }[] = [];
const installed = new Set<string>([SEARCHAPI]);
/** Optional pictures for reviewing the layout; off unless a directory is given. */
const shots = process.env.PIWORK_SEARCH_SETTINGS_SCREENSHOT_DIR;
const shoot = async (target: Page, name: string) => {
  if (shots) {
    await target.screenshot({
      fullPage: true,
      path: join(shots, `search-settings-${name}.png`),
    });
  }
};
try {
  await build({
    bundle: true,
    define: {
      "process.env": "{}",
      "process.env.NEXT_PUBLIC_BASE_PATH": '""',
      "process.env.NODE_ENV": '"development"',
    },
    entryPoints: ["tests/support/search-settings-preview.tsx"],
    jsx: "automatic",
    outfile: join(dir, "preview.js"),
    platform: "browser",
    plugins: [
      {
        name: "mock-next-router",
        setup(plugin) {
          plugin.onResolve({ filter: /^next\/navigation$/ }, () => ({
            namespace: "test",
            path: "router",
          }));
          plugin.onLoad({ filter: /.*/, namespace: "test" }, () => ({
            contents: "export const useRouter = () => ({})",
          }));
        },
      },
    ],
  });
  const css = await postcss([tailwindcss()]).process(
    await readFile("app/globals.css", "utf8"),
    { from: "app/globals.css" }
  );
  await writeFile(join(dir, "preview.css"), css.css);
  await writeFile(
    join(dir, "index.html"),
    '<!doctype html><html lang="zh"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/preview.css"></head><body><div id="root"></div><script src="/preview.js"></script></body></html>'
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address !== "string");
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { height: 900, width: 1280 },
  });
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  // Registered first, so the more specific diagnostic route wins.
  await page.route(
    "**/api/admin/search-settings/channels/*/test",
    async (route) => {
      tests += 1;
      assert.equal(route.request().method(), "POST");
      assert.deepEqual(route.request().postDataJSON(), {
        expectedRevision: 1,
      });
      if (testStatus === 200) {
        await route.fulfill({ json: testResult });
        return;
      }
      await route.fulfill({
        json: {
          error:
            testStatus === 409
              ? "search-settings:revision-conflict"
              : testStatus === 429
                ? "search-settings:rate-limited"
                : "search-settings:unavailable",
        },
        status: testStatus,
      });
    }
  );
  await page.route("**/api/admin/search-settings", async (route) => {
    if (route.request().method() === "PATCH") {
      patches.push(route.request().postDataJSON());
      if (patchStatus !== 200) {
        await route.fulfill({
          json:
            patchStatus === 409
              ? { error: "search-settings:revision-conflict" }
              : patchStatus === 400
                ? {
                    error: "search-settings:invalid-policy",
                    issues: [{ code: "primary_unavailable" }],
                  }
                : { error: "search-settings:unavailable" },
          status: patchStatus,
        });
        return;
      }
      await route.fulfill({ json: view });
      return;
    }
    if (loadFails > 0) {
      loadFails -= 1;
      await route.fulfill({
        json: { error: "search-settings:unavailable" },
        status: 503,
      });
      return;
    }
    await route.fulfill({ json: view });
  });
  await page.route("**/api/admin/pi-packages/catalog?*", (route) =>
    route.fulfill({ json: { items: [], total: 0 } })
  );
  await page.route("**/api/admin/pi-packages", async (route) => {
    await route.fulfill({
      json: {
        packages: [...installed].map(
          (id) => PACKAGES[id as keyof typeof PACKAGES]
        ),
      },
    });
  });
  // Registered after the list, so the more specific upload route wins.
  await page.route("**/api/admin/pi-packages/upload", async (route) => {
    assert.equal(route.request().method(), "POST");
    const body = (route.request().postDataBuffer() ?? Buffer.alloc(0)).toString(
      "latin1"
    );
    uploads.push({
      contentType: route.request().headers()["content-type"] ?? "",
      name: /filename="([^"]+)"/.exec(body)?.[1] ?? "",
    });
    if (uploadStatus !== 200) {
      await route.fulfill({
        json: {
          error: "搜索插件只能包含接口声明，不能包含扩展、技能、提示词或主题",
        },
        status: uploadStatus,
      });
      return;
    }
    installed.add(TAVILY);
    // An upload adds an unconfigured service; the saved policy stays.
    const current = view as { channels: unknown[] };
    view = { ...current, channels: [...current.channels, service(TAVILY)] };
    await route.fulfill({ json: TAVILY_PACKAGE });
  });

  const dialog = page.getByTestId("search-service-dialog");
  const outcome = dialog.getByTestId("search-test-outcome");
  const overview = page.getByTestId("search-overview");
  const hint = page.getByTestId("search-overview-hint");
  const uploadDialog = page.getByTestId("search-upload-dialog");
  const uploadInput = page.getByTestId("search-upload-input");
  const uploadConfirm = page.getByTestId("search-upload-confirm");
  // Found by id: while a dialog is open the rest of the page is aria-hidden.
  const toggle = page.locator("#search-enabled");
  const stateOf = (id: string) =>
    page.getByTestId(`search-service-state-${id}`);
  const configure = (id: string) => page.getByTestId(`search-configure-${id}`);
  const keyOf = (id: string) => page.locator(`#search-channel-${id}-key`);
  const registration = dialog.getByRole("link", {
    name: /注册.*并获取 API Key/,
  });
  const uninstallButtons = () =>
    page.getByRole("button", { exact: true, name: "卸载" });
  /** A file as a chooser hands it over; the browser never opens the package. */
  const pluginFile = (name: string, mimeType = "application/zip") => ({
    buffer: Buffer.from("PK\u0003\u0004the server reads this"),
    mimeType,
    name,
  });

  // A failed read is reported where the switch lives, and a retry recovers.
  await page.goto(`http://127.0.0.1:${address.port}`);
  await expect(overview.getByRole("alert")).toContainText("无法读取搜索设置");
  await expect(page.getByRole("switch", { name: "联网搜索" })).toBeDisabled();
  await page.getByRole("button", { exact: true, name: "重试" }).click();
  // The service that ships with piwork is listed before anything is installed.
  await expect(hint).toHaveText("已关闭。已保存的服务和凭据会保留。");
  await expect(page.getByRole("heading", { name: "搜索服务" })).toBeVisible();
  await expect(
    page.getByTestId(`search-service-builtin-${SEARCHAPI}`)
  ).toHaveText("内置");
  await expect(stateOf(SEARCHAPI)).toHaveText("待配置");
  await expect(toggle).toBeEnabled();
  await expect(toggle).not.toBeChecked();
  await expect(uninstallButtons()).toHaveCount(0);
  await expect(page.getByText("尚未安装搜索服务")).toHaveCount(0);
  await shoot(page, "builtin");

  // Its credential dialog opens where the service is listed.
  const key = keyOf(SEARCHAPI);
  await configure(SEARCHAPI).click();
  await expect(
    dialog.getByRole("heading", { name: "配置 Google (SearchApi)" })
  ).toBeVisible();
  await expect(dialog).toContainText(
    "搜索词和此服务的 API Key 将发送至 www.searchapi.io"
  );
  await expect(key).toBeVisible();
  await expect(key).toHaveAttribute("type", "password");
  await expect(key).toHaveAttribute("autocomplete", "new-password");
  await expect(dialog.getByRole("button", { name: "测试连接" })).toHaveCount(0);
  await expect(stateOf(SEARCHAPI)).toHaveText("待配置");
  await expect(toggle).not.toBeChecked();
  assert.equal(patches.length, 0, "opening the dialog changes no policy");
  await shoot(page, "builtin-configure");

  // The key is typed once, never rendered as text, and enables the service.
  await key.fill(SECRET);
  await expect(page.getByText(SECRET)).toHaveCount(0);
  view = {
    channels: [service(SEARCHAPI, configured())],
    credentialRefs: [],
    policy: { enabled: true, primaryChannelId: SEARCHAPI },
    revision: 1,
    status: "ready",
    updatedAt: null,
  };
  await dialog.getByTestId("search-save-enable").click();
  await expect(dialog).toHaveCount(0);
  await expect(stateOf(SEARCHAPI)).toHaveText("使用中");
  await expect(hint).toHaveText("已开启，当前使用 Google (SearchApi)。");
  await expect(toggle).toBeChecked();
  await expect(page.getByText(SECRET)).toHaveCount(0);
  assert.deepEqual(patches, [
    {
      channels: [
        {
          credential: { action: "replace", apiKey: SECRET },
          credentialRef: null,
          credentialSource: "dedicated",
          enabled: true,
          id: SEARCHAPI,
          publicConfig: {},
        },
      ],
      expectedRevision: 0,
      settings: { enabled: true, primaryChannelId: SEARCHAPI },
    },
  ]);

  // A further provider is added by uploading its plugin, with nothing to
  // install from a catalog.
  await expect(
    page.getByRole("button", { exact: true, name: "安装" })
  ).toHaveCount(0);
  await page.getByTestId("search-upload-open").click();
  await expect(uploadDialog).toBeVisible();
  await expect(uploadDialog).toContainText("包内只能有接口声明");
  await expect(uploadConfirm).toBeDisabled();
  await uploadInput.setInputFiles(
    pluginFile("pi-search-tavily.txt", "text/plain")
  );
  // Only a ZIP is taken; anything else is dropped with a message.
  await expect(page.getByText("请选择 .zip 格式的插件包")).toBeVisible();
  await expect(uploadConfirm).toBeDisabled();
  await uploadInput.setInputFiles(pluginFile("pi-search-tavily.zip"));
  await expect(page.getByTestId("search-upload-file")).toHaveText(
    "pi-search-tavily.zip"
  );
  await shoot(page, "upload");
  await uploadConfirm.click();
  // The server's reason is shown, and the choice is kept for another try.
  await expect(page.getByText("搜索插件只能包含接口声明")).toBeVisible();
  await expect(uploadDialog).toBeVisible();
  await expect(page.getByTestId("search-upload-file")).toHaveText(
    "pi-search-tavily.zip"
  );
  uploadStatus = 200;
  await uploadConfirm.click();
  await expect(uploadDialog).toHaveCount(0);
  await expect(page.getByText("已添加 Tavily，请填写 API Key。")).toBeVisible();
  // Each try sent the chosen file as a form, never as JSON.
  assert.deepEqual(
    uploads.map((upload) => upload.name),
    ["pi-search-tavily.zip", "pi-search-tavily.zip"]
  );
  for (const { contentType } of uploads) {
    assert.match(contentType, /^multipart\/form-data; boundary=/);
  }

  // The second service offers to replace the first one, and refuses to be
  // enabled without a usable key.
  await expect(
    dialog.getByRole("heading", { name: "配置 Tavily" })
  ).toBeVisible();
  await expect(dialog.getByTestId("search-save-enable")).toHaveText(
    "切换到此服务"
  );
  await expect(stateOf(TAVILY)).toHaveText("待配置");
  await expect(stateOf(SEARCHAPI)).toHaveText("使用中");
  await dialog.getByTestId("search-save-enable").click();
  await expect(dialog.getByRole("alert")).toContainText(
    "请先配置有效的搜索凭据"
  );
  assert.equal(patches.length, 1);

  // Rejected saves keep the typed key; only a reload drops it.
  const tavilyKey = keyOf(TAVILY);
  await tavilyKey.fill("tavily-key");
  patchStatus = 503;
  await page.locator("#search-save").click();
  await expect(dialog.getByRole("alert")).toContainText("保存失败");
  await expect(tavilyKey).toHaveValue("tavily-key");
  patchStatus = 400;
  await page.locator("#search-save").click();
  await expect(dialog.getByRole("alert")).toContainText("没有可用的搜索服务");
  await expect(tavilyKey).toHaveValue("tavily-key");
  patchStatus = 409;
  await page.locator("#search-save").click();
  await expect(dialog.getByRole("alert")).toContainText("配置已被其他人修改");
  await expect(tavilyKey).toHaveValue("tavily-key");
  await dialog.getByRole("button", { exact: true, name: "重新加载" }).click();
  await expect(tavilyKey).toHaveValue("");
  assert.equal(patches.length, 4);

  // A successful save and a failed test are separate outcomes.
  patchStatus = 200;
  view = {
    channels: [service(SEARCHAPI, configured()), service(TAVILY, configured())],
    credentialRefs: [],
    policy: { enabled: true, primaryChannelId: SEARCHAPI },
    revision: 2,
    status: "ready",
    updatedAt: null,
  };
  await tavilyKey.fill("tavily-key");
  await dialog.getByTestId("search-save-test").click();
  await expect(outcome).toContainText("配置已保存；本次测试失败");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await expect(tavilyKey).toHaveValue("");
  await expect(dialog.getByTestId("search-service-status")).toContainText(
    "最近测试失败：供应商拒绝了凭据"
  );
  assert.equal(tests, 1);

  const testButton = dialog.getByTestId("search-service-test");
  testStatus = 409;
  await testButton.click();
  await expect(outcome).toContainText("服务配置已变更");
  testStatus = 429;
  await testButton.click();
  await expect(outcome).toContainText("测试过于频繁");
  testStatus = 200;
  // A request the host refused to send is not reported as a provider outage.
  testResult = {
    ...(testResult as object),
    durationMs: 8,
    errorCode: "search_endpoint_blocked",
  };
  await testButton.click();
  await expect(outcome).toContainText("接口域名解析到了非公网地址，请求未发出");
  await expect(outcome).not.toContainText("供应商服务不可用");
  testResult = {
    applied: false,
    channelRevision: 1,
    durationMs: 800,
    errorCode: null,
    provider: "tavily",
    status: "passed",
  };
  await testButton.click();
  await expect(outcome).toContainText("本次结果未记录");
  testResult = { ...(testResult as object), applied: true };
  await testButton.click();
  await expect(outcome).toContainText("本次测试通过");

  // The dialog describes this service only.
  await expect(registration).toHaveAttribute("href", "https://app.tavily.com/");
  await expect(registration).toHaveAttribute("target", "_blank");
  await dialog.getByText("服务详情", { exact: true }).click();
  await expect(dialog.getByText("按时间范围严格筛选。")).toBeVisible();
  await expect(dialog.getByText("不支持时间筛选。")).toHaveCount(0);
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
  await shoot(page, "configured");

  // Switching replaces the one selected service and leaves both keys saved.
  view = {
    ...(view as object),
    policy: { enabled: true, primaryChannelId: TAVILY },
    revision: 3,
  };
  await dialog.getByTestId("search-save-enable").click();
  await expect(dialog).toHaveCount(0);
  await expect(stateOf(TAVILY)).toHaveText("使用中");
  await expect(stateOf(SEARCHAPI)).toHaveText("已配置");
  await expect(hint).toHaveText("已开启，当前使用 Tavily。");
  assert.deepEqual(patches.at(-1), {
    channels: [],
    expectedRevision: 2,
    settings: { enabled: true, primaryChannelId: TAVILY },
  });

  // The switch turns web search off and keeps the services and their keys.
  view = {
    channels: [service(SEARCHAPI, configured()), service(TAVILY, configured())],
    credentialRefs: [],
    policy: { enabled: false, primaryChannelId: TAVILY },
    revision: 4,
    status: "disabled",
    updatedAt: null,
  };
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(hint).toHaveText("已关闭。已保存的服务和凭据会保留。");
  await expect(stateOf(TAVILY)).toHaveText("已配置");
  await expect(stateOf(SEARCHAPI)).toHaveText("已配置");
  assert.deepEqual(patches.at(-1), {
    channels: [],
    expectedRevision: 3,
    settings: { enabled: false, primaryChannelId: TAVILY },
  });

  // A saved service reopens with its own details and can be enabled again.
  await configure(SEARCHAPI).click();
  await expect(
    dialog.getByRole("heading", { name: "配置 Google (SearchApi)" })
  ).toBeVisible();
  // Nothing is unsaved, so the button only speaks of enabling: a saved and
  // tested service is not in use until the administrator takes this step.
  await expect(dialog.getByTestId("search-save-enable")).toHaveText(
    "启用此服务"
  );
  await expect(key).toHaveAttribute("placeholder", "留空表示保留已保存的凭据");
  await expect(registration).toHaveAttribute(
    "href",
    "https://www.searchapi.io/"
  );
  await dialog.getByText("服务详情", { exact: true }).click();
  await expect(dialog.getByText("不支持时间筛选。")).toBeVisible();
  await dialog.getByRole("button", { exact: true, name: "取消" }).click();
  await expect(dialog).toHaveCount(0);

  // Only an uploaded service can be removed, and removing it says what that
  // means for web search. The built-in one has no uninstall action.
  await expect(uninstallButtons()).toHaveCount(1);
  await uninstallButtons().click();
  await expect(page.getByRole("alertdialog")).toContainText("确认卸载 Tavily");
  await expect(page.getByRole("alertdialog")).toContainText("搜索凭据");
  await page.getByRole("button", { exact: true, name: "取消" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  const fits = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(await fits(), true);
  await page.setViewportSize({ height: 844, width: 390 });
  assert.equal(await fits(), true, "no mobile horizontal overflow");
  await shoot(page, "mobile-light");
  await configure(TAVILY).click();
  await expect(dialog).toBeVisible();
  assert.equal(await fits(), true, "the dialog fits a phone screen");
  await shoot(page, "mobile-dialog-light");
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await shoot(page, "mobile-dialog-dark");
  await dialog.getByRole("button", { exact: true, name: "取消" }).click();

  assert.deepEqual(pageErrors, []);
  console.log(
    "Search UX: the built-in service is configured without installation, a further provider is added by uploading its plugin, both are enabled, tested, switched and turned off on the Pi packages page; the key never renders as text; rejected saves keep the input; no mobile overflow."
  );
} finally {
  await browser?.close();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await rm(dir, { force: true, recursive: true });
}
