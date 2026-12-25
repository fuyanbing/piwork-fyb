import { expect, test, type Page } from "@playwright/test";

const user = { id: "user1", name: "Demo", email: "demo@example.test" };
const projectId = "b9e8ef4e-6d13-4cb2-8aa4-94c251abb9f1";

async function workspace(page: Page, role = "admin") {
  const api: Record<string, unknown> = {
    "/api/auth/session": { user },
    "/api/profile": { profile: { account: { ...user, role } } },
    "/api/models": {
      allowSwitch: true,
      defaultModelId: "model",
      models: [{ id: "model", name: "Demo Model" }],
    },
    "/api/projects": {
      projects: [{ id: projectId, name: "Example project", userId: user.id }],
    },
    "/api/history": { chats: [], hasMore: false },
    "/api/messages": {
      messages: [],
      isReadonly: false,
      myRole: "owner",
      participants: [],
      visibility: "private",
    },
    "/api/skills": { skills: [] },
    "/api/search/capability": { available: false },
    "/api/library": [],
    "/api/upload-settings": { maxFileSizeMB: 1 },
  };
  await page.route("*://*/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return path in api
      ? route.fulfill({ json: api[path] })
      : route.fulfill({
          status: 404,
          json: { message: "Unexpected request " + path },
        });
  });
}

test("an expired session keeps the destination through sign-in", async ({
  page,
}) => {
  await workspace(page);
  let signedIn = false;
  await page.route("*://*/api/auth/**", (route) => {
    const request = route.request();
    if (request.url().endsWith("/csrf"))
      return route.fulfill({ json: { csrfToken: "test-token" } });
    if (request.url().endsWith("/callback/credentials")) {
      const data = new URLSearchParams(request.postData() || "");
      signedIn =
        data.get("email") === user.email &&
        data.get("csrfToken") === "test-token";
      return route.fulfill({ json: { url: "/" } });
    }
    return route.fulfill({ json: signedIn ? { user } : null });
  });
  await page.goto("/documents");
  await expect(page).toHaveURL(/login\?callbackUrl=/);
  await page.locator("[name=email]").fill(user.email);
  await page.locator("[name=password]").fill("demo-password");
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL("/documents");
  await expect(page.getByRole("heading", { name: "我的文档" })).toBeVisible();
});

test("project selection binds the new chat before streaming a response", async ({
  page,
}) => {
  await workspace(page);
  const calls: string[] = [];
  await page.route("*://*/api/projects/*/chats", (route) => {
    const id = route.request().postDataJSON().id;
    calls.push("project:" + id);
    return route.fulfill({ status: 201, json: { chat: { id } } });
  });
  await page.route("*://*/api/chat", (route) => {
    const data = route.request().postDataJSON();
    calls.push("chat:" + data.id);
    expect(data.selectedChatModel).toBe("model");
    expect(data.message.parts[0].text).toBe("Hello");
    const frames = [
      { type: "start", messageId: "assistant1" },
      { type: "text-start", id: "a" },
      { type: "text-delta", id: "a", delta: "**First**" },
      { type: "text-delta", id: "a", delta: " second" },
      { type: "text-end", id: "a" },
      { type: "source-url", url: "https://pi.dev/docs", title: "Pi" },
      {
        type: "data-web-source",
        data: {
          url: "https://pi.dev/docs",
          snippet: "Reference documentation",
        },
      },
      { type: "source-url", url: "http://localhost:3000/" },
      { type: "finish" },
    ];
    return route.fulfill({
      contentType: "text/event-stream",
      body:
        frames
          .map((chunk) => "data: " + JSON.stringify(chunk) + "\r\n\r\n")
          .join("") + "data: [DONE]\n\n",
    });
  });
  await page.goto("/?prompt=Hello");
  const input = page.locator("textarea");
  await expect(input).toHaveValue("Hello");
  await expect(page.getByRole("button", { name: "Demo Model" })).toBeVisible();
  await page
    .locator("form")
    .getByRole("button", { name: "项目", exact: true })
    .click();
  await page.getByRole("button", { name: "Example project" }).click();
  await input.press("Enter");
  await expect(page.locator("article strong")).toHaveText("First");
  await expect(page.locator("article").last()).toContainText("First second");
  const chatId = page.url().split("/").at(-1);
  expect(calls).toEqual(["project:" + chatId, "chat:" + chatId]);
  await expect(page).toHaveURL("/projects/" + projectId + "/chat/" + chatId);
  await expect(input).toHaveValue("");
  await page.getByRole("button", { name: "1个来源" }).click();
  await expect(page.getByText("Reference documentation")).toBeVisible();
});

test("mobile drawer closes on navigation and hides admin for members", async ({
  page,
}) => {
  await workspace(page, "member");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("aside")).toBeHidden();
  await page.getByTitle("切换侧边栏").click();
  await page.locator('aside a[href="/documents"]').click();
  await expect(page.locator("aside")).toBeHidden();
  await page.goto("/admin/models");
  await expect(page).toHaveURL("/settings/profile");
});

test("installing a provider opens key entry and enables the first default model", async ({
  page,
}) => {
  await workspace(page);
  const provider = {
    name: "DeepSeek",
    providerKey: "deepseek",
    packageId: "piwork-llm-deepseek",
    version: "1.0.0",
    description: "Test",
    networkHosts: ["example.test"],
    credentialFields: [
      {
        variable: "api_key",
        label: { en: "API Key" },
        type: "secret-input",
        required: true,
      },
    ],
    models: [
      {
        modelId: "demo",
        modelType: "llm",
        label: { en: "Demo" },
        features: { vision: true, toolCall: true },
        properties: { contextSize: 4096 },
      },
    ],
  };
  const installation = {
    ...provider,
    id: "provider1",
    credentialReadable: true,
    credentialsConfigured: false,
    credentialSummary: {},
    enabled: true,
    enabledModels: [] as string[],
    defaultModelId: null as string | null,
  };
  let installed = false;
  await page.route("*://*/api/admin/model-plugins**", (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      installed = request.postDataJSON().packageId === provider.packageId;
      return route.fulfill({ status: 201, json: { id: installation.id } });
    }
    if (request.method() === "PATCH") {
      const update = request.postDataJSON();
      if (update.credentials)
        installation.credentialsConfigured =
          update.credentials.api_key === "example";
      else Object.assign(installation, update);
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({
      json: {
        available: [{ ...provider, installed }],
        installed: installed ? [installation] : [],
      },
    });
  });
  await page.goto("/admin/models");
  await page.getByRole("button", { name: "安装", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "安装供应商" })
    .click();
  await page.locator("input[type=password]").fill("example");
  await page.getByRole("button", { name: "验证并保存 API Key" }).click();
  const toggle = page.getByRole("switch", { name: "启用 demo" });
  await expect(toggle).toBeEnabled();
  await page.locator(".el-switch").filter({ has: toggle }).click();
  await expect(toggle).toBeChecked();
  expect(installation.defaultModelId).toBe("demo");
  await expect(page.locator(".el-message--error")).toHaveCount(0);
});

test("slash commands support keyboard navigation, skill selection and cancellation", async ({
  page,
}) => {
  await workspace(page);
  await page.route("*://*/api/skills", (route) =>
    route.fulfill({
      json: {
        skills: [
          {
            name: "demo-skill",
            displayName: "Demo Skill",
            description: "Demonstration",
          },
        ],
      },
    }),
  );
  await page.goto("/");
  const input = page.locator("textarea");
  await input.fill("/");
  await expect(page.getByRole("option")).toHaveCount(8);
  await input.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toContainText(
    "/clear",
  );
  await input.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await input.fill("/theme");
  await input.press("Enter");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await input.fill("/demo");
  await input.press("Tab");
  await expect(input).toHaveValue("");
  await expect(
    page.locator("form").getByRole("button", { name: "Demo Skill" }),
  ).toBeVisible();
  await input.press("Backspace");
  await expect(input).toHaveValue("/demo-skill");
  await input.fill("/purge");
  await input.press("Enter");
  await page.getByRole("button", { name: "取消", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("article")).toHaveCount(0);
});

test("the configured upload limit is respected before a file leaves the browser", async ({
  page,
}) => {
  await workspace(page);
  let uploads = 0;
  await page.route("*://*/api/files/upload", (route) => {
    uploads++;
    return route.fulfill({ status: 400, json: {} });
  });
  await page.goto("/documents");
  await expect(page.getByText(/1 MB/)).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({
    name: "sample.txt",
    mimeType: "text/plain",
    buffer: Buffer.alloc(1024 * 1024 + 1),
  });
  await expect(page.locator(".el-message--warning")).toContainText(
    "sample.txt",
  );
  expect(uploads).toBe(0);
});

test("long messages become text attachments without duplicating their body", async ({
  page,
}) => {
  await workspace(page);
  await page.route("*://*/api/files/upload", (route) =>
    route.fulfill({
      json: {
        name: "excerpt.txt",
        contentType: "text/plain",
        url: "/api/files/excerpt",
      },
    }),
  );
  await page.route("*://*/api/chat", (route) => route.fulfill({ status: 204 }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Demo Model" })).toBeVisible();
  const input = page.locator("textarea");
  await input.fill("a".repeat(2001));
  const sent = page.waitForRequest("*://*/api/chat");
  await input.press("Enter");
  expect((await sent).postDataJSON().message.parts).toEqual([
    {
      type: "file",
      filename: "excerpt.txt",
      mediaType: "text/plain",
      url: "/api/files/excerpt",
    },
  ]);
});

test("a generated document opens next to chat and saves an accepted suggestion", async ({
  page,
}) => {
  await workspace(page);
  const id = "278f9c1f-3112-4f40-9801-a0e4ba984c3a";
  const createdAt = "2025-05-01T12:00:00Z";
  await page.route("*://*/api/chat", (route) => {
    const frames = [
      { type: "start", messageId: "a1" },
      ...["kind", "id", "title", "clear", "textDelta", "finish"].map(
        (key, i) => ({
          type: "data-" + key,
          transient: true,
          data: ["text", id, "Notes", null, "Draft", null][i],
        }),
      ),
      {
        type: "tool-input-available",
        toolName: "createDocument",
        toolCallId: "t1",
        input: {},
      },
      {
        type: "tool-output-available",
        toolCallId: "t1",
        output: { title: "Notes", id, kind: "text" },
      },
    ];
    return route.fulfill({
      contentType: "text/event-stream",
      body:
        frames.map((f) => "data: " + JSON.stringify(f) + "\n\n").join("") +
        "data: [DONE]\n\n",
    });
  });
  await page.route("*://*/api/document?*", (route) =>
    route.fulfill({
      json: [{ id, title: "Notes", kind: "text", content: "Draft", createdAt }],
    }),
  );
  await page.route("*://*/api/suggestions?*", (route) =>
    route.fulfill({
      json: [
        {
          id: "s1",
          originalText: "Draft",
          suggestedText: "Final",
          documentCreatedAt: createdAt,
        },
      ],
    }),
  );
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Demo Model" })).toBeVisible();
  const input = page.locator("textarea");
  await input.fill("Create a document");
  await input.press("Enter");
  const panel = page.locator("aside").filter({ hasText: "Notes" });
  await expect(panel.locator(".prose")).toContainText("Draft");
  await panel.locator("summary").click();
  await panel.locator("details button").click();
  await expect(panel.locator("textarea")).toHaveValue("Final");
  const saving = page.waitForRequest(
    (r) => r.url().includes("/api/document?") && r.method() === "POST",
  );
  await panel.getByRole("button", { name: "保存", exact: true }).click();
  expect((await saving).postDataJSON()).toMatchObject({
    content: "Final",
    isManualEdit: true,
  });
});
