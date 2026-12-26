import { readFile } from "node:fs/promises";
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
  await expect(panel.locator(".ProseMirror")).toHaveText("Final");
  const saving = page.waitForRequest(
    (r) => r.url().includes("/api/document?") && r.method() === "POST",
  );
  await panel.getByRole("button", { name: "保存", exact: true }).click();
  expect((await saving).postDataJSON()).toMatchObject({
    content: "Final",
    isManualEdit: true,
  });
});
async function documentFixture(page: Page, kind: string, initial: string) {
  await workspace(page);
  const id = projectId,
    createdAt = "2026-01-01T00:00:00Z";
  let content = initial;
  await page.route("*://*/api/library", (route) =>
    route.fulfill({
      json: [
        {
          kind: "file",
          source: "ai",
          name: "Artifact",
          id,
          documentId: id,
          parentId: null,
          updatedAt: createdAt,
        },
      ],
    }),
  );
  await page.route("*://*/api/suggestions?*", (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route("*://*/api/document?*", (route) => {
    if (route.request().method() === "POST") {
      const data = route.request().postDataJSON();
      expect(data).toMatchObject({ kind, isManualEdit: true });
      content = data.content;
    }
    return route.fulfill({
      json: [
        { id, createdAt, kind, content, title: "Artifact" },
        {
          id,
          createdAt: "2025-01-01T00:00:00Z",
          kind,
          content: "Old version",
          title: "Artifact",
        },
      ],
    });
  });
  await page.goto("/documents");
  await page.locator("article button").filter({ hasText: "Artifact" }).click();
  return () => content;
}
test("rich text saves Markdown and exposes read-only history", async ({
  page,
}) => {
  const content = await documentFixture(page, "text", "Hello");
  const rich = page.locator(".ProseMirror");
  await rich.click();
  await rich.press("Control+a");
  await page.getByTitle("加粗", { exact: true }).click();
  await expect(rich.locator("strong")).toHaveText("Hello");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect.poll(content).toBe("**Hello**");
  await page.getByTitle("查看更改").click();
  await expect(page.locator("del,.line-through").first()).toContainText("Old");
  await page.getByTitle("查看上一版本").click();
  await expect(page.locator(".el-dialog .prose")).toHaveText("Old version");
  await expect(rich).toHaveCount(0);
});
test("sheet supports quoted CSV, keyboard navigation, paste and undo", async ({
  page,
}) => {
  const content = await documentFixture(page, "sheet", 'a,"b,c"\n1,2');
  const a = page.getByLabel("A2", { exact: true }),
    b = page.getByLabel("B2", { exact: true });
  await expect(page.getByLabel("B1", { exact: true })).toHaveValue("b,c");
  await a.fill("3");
  await a.press("Tab");
  await expect(b).toBeFocused();
  await b.evaluate((el) => {
    const dt = new DataTransfer();
    dt.setData("text/plain", "4\t5\n6\t7");
    el.dispatchEvent(
      new ClipboardEvent("paste", { bubbles: true, clipboardData: dt }),
    );
  });
  await expect(page.getByLabel("C3", { exact: true })).toHaveValue("7");
  await page.getByTitle("撤销", { exact: true }).click();
  await expect(b).toHaveValue("2");
  await page.getByTitle("重做", { exact: true }).click();
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect.poll(content).toBe('a,"b,c"\n3,4,5\n,6,7');
  await b.click();
  await page.getByLabel("C3", { exact: true }).click({ modifiers: ["Shift"] });
  await expect(page.locator('td[aria-selected="true"]')).toHaveCount(4);
  await page.keyboard.press("Delete");
  await expect(b).toHaveValue("");
  await page.getByTitle("撤销", { exact: true }).click();
  await expect(b).toHaveValue("4");
});
test("Python runs only on request in an isolated worker and can be stopped", async ({
  page,
}) => {
  await documentFixture(
    page,
    "code",
    "from js import globalThis\nprint(globalThis.location.origin)\nprint(6*7)",
  );
  await expect(page.locator(".cm-content")).toBeVisible();
  const log = page.getByRole("log");
  await expect(log).toHaveCount(0);
  await page.getByTitle("执行代码").click();
  await expect(log).toContainText("42", { timeout: 15000 });
  await expect(log).toContainText("null");
  await page.getByTitle("清空控制台").click();
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText("raise ValueError('demo-error')");
  await page.getByTitle("执行代码").click();
  await expect(log).toContainText("ValueError: demo-error", { timeout: 10000 });
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText("while True: pass");
  await page.getByTitle("执行代码").click();
  await page.getByRole("button", { name: "停止", exact: true }).click();
  await expect(log).toContainText("已停止");
  await expect(page.locator("iframe[sandbox]")).toHaveCount(0);
});
test("invitations verify the token before showing actions and never auto-join", async ({
  page,
}) => {
  await workspace(page);
  let joins = 0;
  await page.route("*://*/api/chat/share/join", (route) => {
    joins++;
    return route.fulfill({ json: { chatId: projectId } });
  });
  await page.route("*://*/api/invitations", (route) => {
    const { kind, id, token } = route.request().postDataJSON();
    expect(kind).toBe("chat");
    expect(id).toBe(projectId);
    return route.fulfill({
      json:
        token === "valid"
          ? {
              valid: true,
              enabled: true,
              isMember: true,
              ownerName: "Demo",
              title: "Shared review",
              messageCount: 5,
              participantCount: 2,
            }
          : { valid: false },
    });
  });
  await page.goto("/chat/" + projectId + "/join?t=expired");
  await expect(page.getByRole("dialog")).toContainText("链接已失效");
  await expect(page.getByText("Shared review")).toHaveCount(0);
  await page.goto("/chat/" + projectId + "/join?t=valid");
  await expect(page.getByRole("dialog")).toContainText("Shared review");
  await page.getByRole("button", { name: "进入对话" }).click();
  await expect(page).toHaveURL("/chat/" + projectId);
  expect(joins).toBe(0);
});
test("role policy tabs update only the selected policy", async ({ page }) => {
  await workspace(page);
  const role = {
    id: projectId,
    type: "system",
    name: "Editors",
    description: "Review",
    memberIds: [user.id],
  };
  await page.route("*://*/api/admin/roles", (route) =>
    route.fulfill({
      json: {
        roles: [
          role,
          { ...role, id: "other", name: "Observers", memberIds: [] },
        ],
        members: [user],
      },
    }),
  );
  let update: unknown;
  await page.route("*://*/api/admin/roles/*/policies", (route) => {
    if (route.request().method() === "PUT")
      update = route.request().postDataJSON();
    return route.fulfill({
      json: {
        role: { ...role, modelPolicy: null, tokenPolicy: null },
        catalog: { models: [] },
        usage: { daily: 1, monthly: 1, missing: 0 },
      },
    });
  });
  await page.goto("/admin/organization?view=permissions");
  await expect(page.locator("main table")).toContainText(user.email);
  await page.getByRole("button", { name: "Token 额度", exact: true }).click();
  await page.getByLabel("额度配置").check();
  await page.getByLabel("每日 Token 额度").fill("100");
  await page.getByRole("button", { name: "保存更改" }).click();
  await expect
    .poll(() => update)
    .toEqual({
      tokenPolicy: { daily: 100, monthly: null, perRun: null, action: "block" },
    });
  const other = page.getByRole("button", { name: /Observers/ });
  await other.click();
  await expect(other).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main table")).toBeVisible();
  await expect(page.locator("main table")).not.toContainText(user.email);
});

test("AI edits and suggestions refresh the matching open document without a data-id frame", async ({
  page,
}) => {
  await workspace(page);
  const id = projectId,
    createdAt = "2026-01-01T00:00:00Z";
  const doc = { id, title: "Review", kind: "text" };
  let change = false,
    suggest = false;
  await page.route("*://*/api/messages?*", (route) =>
    route.fulfill({
      json: {
        messages: [
          {
            id: "doc",
            role: "assistant",
            parts: [
              {
                type: "tool-createDocument",
                toolCallId: "create",
                state: "output-available",
                output: doc,
              },
            ],
          },
        ],
        myRole: "owner",
        isReadonly: false,
        participants: [],
        visibility: "private",
      },
    }),
  );
  await page.route("*://*/api/document?*", (route) =>
    route.fulfill({
      json: [{ ...doc, content: change ? "Updated" : "Original", createdAt }],
    }),
  );
  await page.route("*://*/api/suggestions?*", (route) =>
    route.fulfill({
      json: suggest
        ? [
            {
              id: "s",
              documentCreatedAt: createdAt,
              originalText: "Updated",
              suggestedText: "Final",
              description: "Suggestion",
              isResolved: false,
            },
          ]
        : [],
    }),
  );
  await page.route("*://*/api/chat", (route) => {
    const toolName = change ? "requestSuggestions" : "updateDocument";
    if (change) suggest = true;
    change = true;
    const frames = [
      { type: "start", messageId: toolName },
      {
        type: "tool-input-available",
        toolCallId: toolName,
        toolName,
        input: { id },
      },
      { type: "tool-output-available", toolCallId: toolName, output: doc },
    ];
    return route.fulfill({
      contentType: "text/event-stream",
      body:
        frames.map((f) => "data: " + JSON.stringify(f) + "\n\n").join("") +
        "data: [DONE]\n\n",
    });
  });
  await page.goto("/chat/" + id);
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await expect(page.locator(".ProseMirror")).toHaveText("Original");
  await page.getByRole("button", { name: "润色文本" }).click();
  await expect(page.locator(".ProseMirror")).toHaveText("Updated");
  await page.getByRole("button", { name: "请求建议" }).click();
  await expect(page.locator(".suggestion-highlight")).toHaveText("Updated");
  await page.locator(".suggestion-highlight").click();
  await expect(page.getByText("Suggestion", { exact: true })).toBeVisible();
});

test("a stale autosave keeps the local draft until the user reloads", async ({
  page,
}) => {
  await documentFixture(page, "text", "Initial");
  const editor = page.locator(".ProseMirror");
  await expect(editor).toHaveText("Initial");
  let saves = 0;
  await page.route("*://*/api/document?*", (route) => {
    if (route.request().method() === "POST") {
      saves++;
      expect(route.request().postDataJSON().baseCreatedAt).toBe(
        "2026-01-01T00:00:00Z",
      );
      return route.fulfill({
        status: 409,
        json: { error: "version_conflict" },
      });
    }
    return route.fulfill({
      json: [
        {
          id: projectId,
          kind: "text",
          content: "AI revision",
          title: "Artifact",
          createdAt: "2026-01-02T00:00:00Z",
        },
      ],
    });
  });
  await editor.fill("Local draft");
  await expect(page.getByRole("alert")).toContainText("自动保存已暂停");
  await expect(editor).toHaveText("Local draft");
  await editor.press("Control+s");
  await page.getByRole("button", { name: "加载最新版本" }).click();
  await expect(editor).toHaveText("AI revision");
  expect(saves).toBe(1);
});

test("project prompts stay centered and cancel without creating records", async ({
  page,
}) => {
  await workspace(page);
  let writes = 0;
  await page.route("**/api/projects", (route) => {
    if (route.request().method() !== "GET") writes++;
    return route.fallback();
  });
  await page.goto("/projects");
  await page.getByRole("button", { name: "新建项目" }).click();
  const dialog = page.locator(".el-dialog:visible");
  await expect(dialog).toContainText("项目名称");
  await expect(dialog).toHaveCSS("width", "420px");
  const submit = dialog.getByRole("button", { name: "新建项目" });
  await expect(submit).toBeDisabled();
  await dialog.getByRole("textbox").fill("Product planning");
  await expect(submit).toBeEnabled();
  await page.setViewportSize({ width: 375, height: 740 });
  await expect
    .poll(async () => {
      const rect = await dialog.boundingBox();
      return (
        !!rect &&
        rect.width <= 343 &&
        Math.abs(rect.y + rect.height / 2 - 370) < 2
      );
    })
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(writes).toBe(0);
});

test("chat search supports keyboard selection and closes after navigation", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/history/search?*", (route) =>
    route.fulfill({
      json: {
        chats: [
          { id: "a", title: "One" },
          { id: projectId, title: "Two", snippet: "second result" },
        ],
      },
    }),
  );
  await page.goto("/");
  await expect(page.locator("textarea")).toBeVisible();
  await page.keyboard.press("Control+k");
  const dialog = page.locator(".el-dialog:visible");
  await expect(dialog).toHaveCSS("width", "720px");
  await expect(dialog).toContainText("second result");
  const input = dialog.getByRole("textbox");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page).toHaveURL("/chat/" + projectId);
  await expect(dialog).toHaveCount(0);
});

test("overview uses backend counts for the donut independently of task totals", async ({
  page,
}) => {
  await workspace(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const count = { total: 2, enabled: 1 };
  await page.route("**/api/admin/overview", (route) =>
    route.fulfill({
      json: {
        metrics: {
          tasks: { total: 10, changePct: 0 },
          successRate: { rate: 50, previousRate: 55 },
          activeUsers: { current: 3, changePct: null },
          skills: count,
          tools: count,
        },
        trend: [{ date: "2026-10-01", succeeded: 5, failed: 1, aborted: 4 }],
        distribution: [
          { backend: "sandbox_rpc", count: 3 },
          { backend: "in_process", count: 1 },
        ],
        services: [{ key: "database", status: "error" }],
        recentRuns: [],
        activities: [],
        skills: [],
      },
    }),
  );
  await page.goto("/admin");
  const legend = page.getByRole("img", { name: "任务类型分布环形图" });
  await expect(legend.locator("canvas")).toBeVisible();
  await expect(
    page.getByRole("img", { name: /趋势柱状图/ }).locator("canvas"),
  ).toBeVisible();
  await expect(page.getByText("75%", { exact: true })).toBeVisible();
  await expect(page.getByText("25%", { exact: true })).toBeVisible();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  expect(errors).toEqual([]);
});

test("token charts show model totals and proportions and refresh identical filters", async ({
  page,
}) => {
  await workspace(page);
  let calls = 0;
  const rows = [
    {
      id: "1",
      key: "provider / Alpha",
      tokens: 300,
      users: 2,
      conversations: 3,
      change: 5,
    },
    {
      id: "2",
      key: "provider / Beta",
      tokens: 100,
      users: 1,
      conversations: 1,
      change: null,
    },
  ];
  await page.route("**/api/admin/token-statistics?*", (route) => {
    calls++;
    return route.fulfill({
      json: {
        summary: {
          tokens: 400,
          users: 3,
          conversations: 4,
          average: 100,
          recorded: 4,
          completed: 4,
        },
        changes: { tokens: 0, users: null, conversations: 1, average: -2 },
        departmentOptions: [],
        models: rows,
        departments: rows,
        roles: [],
        trend: [{ day: "2026-10-01", values: [300, 100] }],
      },
    });
  });
  await page.goto("/admin/token-statistics");
  const chart = page.getByRole("img", { name: "Token 使用趋势" });
  await expect(chart.locator("canvas")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "按模型统计" }).locator("canvas"),
  ).toBeVisible();
  await expect(page.getByText("Alpha", { exact: true })).toBeVisible();
  await expect(page.getByText("75%", { exact: true })).toBeVisible();
  const details = page.getByRole("table", { name: "部门使用明细" });
  await expect(
    details.getByRole("row").nth(1).getByRole("cell", { name: "150" }),
  ).toBeVisible();
  await expect(details.getByRole("row").nth(2)).toContainText("暂无对比");
  await page.locator("main form button").click();
  await expect.poll(() => calls).toBe(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => (await chart.boundingBox())?.width ?? 1000)
    .toBeLessThan(390);
  await expect(chart.locator("canvas")).toBeVisible();
});

test("skill installer separates link, ZIP and marketplace without submitting on tab change", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/admin/skills", (route) =>
    route.fulfill({ json: { skills: [] } }),
  );
  await page.route("**/api/skills/catalog", (route) =>
    route.fulfill({ json: { skills: [], categories: [] } }),
  );
  await page.goto("/admin/skills");
  await page.getByRole("button", { name: "安装 Skill" }).click();
  const dialog = page.locator(".el-dialog:visible");
  await expect(dialog).toHaveCSS("width", "672px");
  await dialog.getByRole("tab", { name: "压缩包", exact: true }).click();
  await expect(dialog.locator("input[type=file]")).toHaveAttribute(
    "accept",
    ".zip",
  );
  await dialog.getByRole("tab", { name: "第三方市场" }).click();
  await expect(dialog).toContainText("即将上线");
  await dialog.getByRole("tab", { name: "链接", exact: true }).click();
  const url = dialog.getByRole("textbox");
  await expect(url).toHaveValue("");
  const inspect = dialog.getByRole("button", { name: "解析链接" });
  await url.fill("https://example.test/readme");
  await expect(inspect).toBeDisabled();
  await url.fill("https://github.com/example/skills");
  await expect(inspect).toBeEnabled();
  await page.route("**/api/admin/skills/install", (route) =>
    route.fulfill({
      json: {
        token: "test-preview",
        candidates: [
          { id: "1", name: "Skill A" },
          { id: "2", name: "Skill B" },
        ],
      },
    }),
  );
  await inspect.click();
  await expect(dialog.getByRole("checkbox")).toHaveCount(2);
  await expect(dialog.locator("input:checked")).toHaveCount(0);
  const discarded = page.waitForRequest(
    (r) => r.url().endsWith("/skills/install") && r.method() === "DELETE",
  );
  await dialog.getByRole("tab", { name: "压缩包", exact: true }).click();
  expect((await discarded).postDataJSON()).toEqual({ token: "test-preview" });
});

test("scheduled task attachments follow the prompt once and are not auto-sent", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/scheduled-tasks", (route) =>
    route.fulfill({ json: [] }),
  );
  let sent = 0;
  await page.route("**/api/chat", (route) => {
    sent++;
    return route.abort();
  });
  let uploads = 0;
  await page.route("**/api/files/upload", (route) => {
    uploads++;
    return route.fulfill({
      json: {
        name: "report.txt",
        contentType: "text/plain",
        url: "/api/files/report",
      },
    });
  });
  await page.goto("/scheduled-tasks");
  await page.getByText("AI 前沿日报", { exact: true }).click();
  await expect(page.locator(".el-dialog:visible")).toHaveCSS("width", "512px");
  await page.keyboard.press("Escape");
  await expect(page.locator(".el-dialog:visible")).toHaveCount(0);
  await page.locator("input[type=file]").setInputFiles({
    name: "report.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Draft"),
  });
  await page
    .getByPlaceholder("安排任务", { exact: true })
    .fill("weekly report");
  await page.getByRole("button", { name: "通过 AI 安排任务" }).click();
  await expect(page).toHaveURL(/\/\?prompt=/);
  await expect.poll(() => uploads).toBe(1);
  await expect(page.locator("textarea")).toHaveValue(/weekly report/);
  await expect(page.getByText("report.txt", { exact: true })).toBeVisible();
  expect(uploads).toBe(1);
  expect(sent).toBe(0);
});

test("the custom provider form keeps the key private and separates testing from saving", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/admin/model-plugins", (route) =>
    route.fulfill({ json: { available: [], installed: [] } }),
  );
  const calls: boolean[] = [];
  await page.route("**/api/admin/model-plugins/custom", (route) => {
    calls.push(route.request().postDataJSON().testOnly);
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("/admin/models");
  await page.getByRole("button", { name: "添加自定义模型" }).click();
  const dialog = page.locator(".el-dialog:visible");
  const save = dialog.getByRole("button", { name: "保存", exact: true });
  await expect(save).toBeDisabled();
  await expect(dialog.locator("input[type=number]")).toHaveCount(2);
  await dialog
    .locator("input[type=url]")
    .fill("https://provider.example.test/v1");
  await dialog.locator("#custom-key").fill("test-only");
  await dialog.getByPlaceholder(/gpt-4o/).fill("model");
  await expect(dialog.locator("#custom-key")).toHaveAttribute(
    "type",
    "password",
  );
  await dialog.getByRole("button", { name: "测试连接" }).click();
  await expect.poll(() => calls).toEqual([true]);
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(calls).toEqual([true, false]);
});

test("switching usage heatmap modes preserves per-day recorded and missing values", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/profile", (route) =>
    route.fulfill({
      json: {
        profile: {
          account: { ...user, role: "admin", roles: [] },
          stats: { totalTokens: 45, longestSeconds: 60 },
          activity: [
            { date: "2026-10-01", count: 1, tokens: 45 },
            { date: "2026-10-02", count: 0, tokens: null },
          ],
        },
      },
    }),
  );
  await page.goto("/settings/usage");
  const day = page.locator('[data-date="2026-10-02"]');
  await expect(day).toHaveClass(/bg-muted/);
  await page.getByRole("button", { name: "每周", exact: true }).click();
  await expect(day).toHaveClass(/bg-blue-300/);
  await expect(day).toHaveAccessibleName(/未记录 Token/);
  await day.hover();
  await expect(page.getByRole("tooltip").first()).toContainText("未记录 Token");
});

test("department dialog uses the selected parent and submits a trimmed name", async ({
  page,
}) => {
  await workspace(page);
  let payload: unknown;
  await page.route("**/api/admin/organization", (route) => {
    if (route.request().method() === "POST")
      payload = route.request().postDataJSON();
    return route.fulfill({
      json: {
        departments: [
          { id: projectId, name: "Team", parentId: null, leaderId: null },
        ],
        members: [],
        roles: [],
      },
    });
  });
  await page.goto("/admin/organization");
  await page.getByRole("button", { name: "Team", exact: true }).click();
  await page.getByRole("button", { name: "新建部门" }).click();
  const dialog = page.locator(".el-dialog:visible");
  await expect(dialog).toHaveCSS("width", "460px");
  await dialog.getByRole("textbox").fill(" Research ");
  await dialog.getByRole("button", { name: "创建部门" }).click();
  await expect(dialog).toHaveCount(0);
  expect(payload).toMatchObject({
    parentId: projectId,
    name: "Research",
    leaderId: null,
  });
});

test("a project owner can reopen an invitation and revoke it without minting another", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/projects/*/chats", (route) =>
    route.fulfill({ json: { chats: [] } }),
  );
  await page.route("**/api/projects/*/sources", (route) =>
    route.fulfill({ json: { sources: [] } }),
  );
  let creates = 0,
    active = false;
  const expiresAt = new Date(Date.now() + 86400000).toISOString();
  await page.route("**/api/projects/share*", (route) => {
    const method = route.request().method();
    if (method === "POST") {
      creates++;
      active = true;
      return route.fulfill({
        json: { token: "test-code", inviteExpiresAt: expiresAt },
      });
    }
    if (method === "DELETE") active = false;
    return route.fulfill({
      json: {
        isOwner: true,
        members: [],
        collaborators: [],
        invite: active ? { expiresAt } : null,
      },
    });
  });
  await page.goto("/projects/" + projectId);
  const open = page.getByRole("button", { name: "分享", exact: true });
  const dialog = page.locator(".el-dialog:visible");
  await open.click();
  await expect(dialog.getByRole("textbox", { name: "分享链接" })).toHaveValue(
    /join\?t=test-code/,
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await open.click();
  await expect(dialog.getByRole("textbox", { name: "分享链接" })).toHaveValue(
    /join\?t=test-code/,
  );
  await dialog.getByRole("button", { name: "撤销链接" }).click();
  await expect(
    dialog.getByRole("button", { name: "生成链接", exact: true }),
  ).toBeEnabled();
  expect(active).toBe(false);
  expect(creates).toBe(1);
});

test("single-member role selection replaces the member only after saving", async ({
  page,
}) => {
  await workspace(page);
  const role = {
    id: projectId,
    name: "Reviewers",
    type: "system",
    memberLimit: 1,
    memberIds: [user.id],
    description: "Limited",
  };
  const other = {
    id: "user2",
    name: "Morgan",
    email: "second@example.test",
    departmentName: "QA",
  };
  let updates = 0;
  await page.route("**/api/admin/roles", (route) =>
    route.fulfill({ json: { roles: [role], members: [user, other] } }),
  );
  await page.route("**/api/admin/roles/*/members", (route) => {
    updates++;
    expect(route.request().postDataJSON()).toEqual({ memberIds: [other.id] });
    return route.fulfill({ json: { ...role, memberIds: [other.id] } });
  });
  await page.goto("/admin/organization?view=permissions");
  await page.getByRole("button", { name: "管理成员", exact: true }).click();
  const dialog = page.locator(".el-dialog:visible");
  await expect(dialog.getByText(user.email)).toBeVisible();
  await expect(dialog.getByRole("button", { name: /移出成员/ })).toHaveCount(0);
  await dialog.getByText("选择成员", { exact: true }).click();
  await dialog.getByRole("textbox").fill("QA");
  await dialog.getByText("Morgan", { exact: true }).click();
  expect(updates).toBe(0);
  await dialog.getByRole("button", { name: "保存", exact: true }).click();
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await expect(dialog.getByText(other.email)).toBeVisible();
  expect(updates).toBe(1);
});

test("MCP transport cards keep fields separate and actions visible on short screens", async ({
  page,
}) => {
  await workspace(page);
  await page.setViewportSize({ width: 390, height: 640 });
  await page.route("**/api/admin/mcp-servers", (route) =>
    route.fulfill({ json: { servers: [] } }),
  );
  await page.goto("/admin/tools");
  await page
    .locator("header")
    .getByRole("button", { name: "新增服务" })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("input").first()).toBeFocused();
  await dialog.getByRole("button", { name: /http/i }).click();
  await expect(dialog.locator("input[type=url]")).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "创建服务" }),
  ).toBeInViewport();
  await dialog.getByRole("button", { name: /stdio/i }).click();
  await expect(dialog.locator("input[type=url]")).toHaveCount(0);
  await expect(dialog.locator("textarea")).toHaveCount(2);
  await expect(dialog.getByRole("button", { name: "取消" })).toBeInViewport();
});

test("Pi catalog confirms the displayed version and search ZIP never uploads on file selection", async ({
  page,
}) => {
  await workspace(page);
  let writes = 0;
  const api = "/api/admin/pi-packages";
  await page.route("**" + api + "**", (route) => {
    if (route.request().method() !== "GET") {
      writes++;
      return route.fulfill({ json: {} });
    }
    return route.fulfill({
      json: route.request().url().includes("/catalog?")
        ? {
            items: [{ name: "pi-demo", version: "2.3.0", description: "Demo" }],
            total: 1,
          }
        : { packages: [] },
    });
  });
  await page.route("**/api/admin/search-settings", (route) =>
    route.fulfill({ json: { channels: [], revision: 1, policy: null } }),
  );
  await page.goto("/admin/tools?view=pi-plugins");
  await page.getByRole("article").getByRole("button", { name: "安装" }).click();
  const dialog = page.locator(".el-dialog:visible");
  await expect(dialog).toContainText("npm:pi-demo@2.3.0");
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(dialog).toHaveCount(0);
  const catalog = page.waitForRequest(
    (r) =>
      r.url().includes("/catalog?") &&
      r.url().includes("capability=web-search"),
  );
  await page.getByRole("link", { name: "联网搜索", exact: true }).click();
  await catalog;
  await expect(page).toHaveURL(/capability=web-search/);
  await page.getByRole("button", { name: "上传搜索插件" }).click();
  const upload = dialog.getByRole("button", { name: "上传", exact: true });
  await expect(upload).toBeDisabled();
  await dialog.locator("input[type=file]").setInputFiles({
    name: "sample.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("test"),
  });
  await expect(dialog).toContainText("sample.zip");
  await expect(upload).toBeEnabled();
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(dialog).toHaveCount(0);
  expect(writes).toBe(0);
});

test("the web-search switch preserves the active channel and does not rewrite keys", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/admin/pi-packages**", (route) =>
    route.fulfill({ json: { packages: [], items: [], total: 0 } }),
  );
  const updates: unknown[] = [];
  let policy = { enabled: false, primaryChannelId: "existing" };
  await page.route("**/api/admin/search-settings", (route) => {
    if (route.request().method() === "PATCH") {
      const body = route.request().postDataJSON();
      updates.push(body);
      policy = body.settings;
    }
    return route.fulfill({
      json: {
        channels: ["other", "existing"].map((id) => ({
          id,
          name: id,
          valid: true,
          enabled: true,
          credential: { status: "configured" },
        })),
        revision: 3 + updates.length,
        policy,
      },
    });
  });
  await page.goto("/admin/tools?view=pi-plugins&capability=web-search");
  const toggle = page.getByRole("switch", { name: "联网搜索" });
  const control = page.locator(".el-switch").filter({ has: toggle });
  await expect(toggle).toBeEnabled();
  await control.click();
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeEnabled();
  await control.click();
  await expect(toggle).not.toBeChecked();
  expect(updates).toEqual(
    [true, false].map((enabled, index) => ({
      expectedRevision: 3 + index,
      settings: { enabled, primaryChannelId: "existing" },
      channels: [],
    })),
  );
});

test("saved search service tests without saving, then retests the new revision after a key change", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/admin/pi-packages**", (route) =>
    route.fulfill({ json: { packages: [], items: [], total: 0 } }),
  );
  let revision = 4;
  const calls: string[] = [];
  await page.route("**/api/admin/search-settings", (route) => {
    if (route.request().method() === "PATCH") {
      const body = route.request().postDataJSON();
      calls.push("patch:" + body.channels[0].credential.action);
      revision++;
    }
    return route.fulfill({
      json: {
        revision,
        channels: [
          {
            id: "demo",
            name: "Demo",
            enabled: true,
            access: "ready",
            valid: true,
            revision,
            credential: { status: "configured" },
            diagnostic: { status: "untested" },
          },
        ],
        policy: { enabled: true, primaryChannelId: "demo" },
      },
    });
  });
  await page.route(
    "**/api/admin/search-settings/channels/demo/test",
    (route) => {
      calls.push("test:" + route.request().postDataJSON().expectedRevision);
      return route.fulfill({
        json: {
          status: "passed",
          applied: true,
          durationMs: revision * 11,
          channelRevision: revision,
        },
      });
    },
  );
  await page.goto("/admin/tools?view=pi-plugins&capability=web-search");
  await page.getByRole("button", { name: "配置搜索" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "测试连接" }).click();
  await expect(dialog.getByRole("status")).toContainText("44");
  expect(calls).toEqual(["test:4"]);
  const input = dialog.locator("input[type=password]");
  await input.fill("test-value");
  await dialog.getByRole("button", { name: "保存并测试" }).click();
  await expect(dialog.getByRole("status")).toContainText("55");
  await expect(input).toHaveValue("");
  expect(calls).toEqual(["test:4", "patch:replace", "test:5"]);
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(dialog).toHaveCount(0);
});

function staff(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: "m" + i,
    userId: "u" + i,
    name: "Person " + (i + 1),
    email: "test" + i + "@example.test",
    role: "member",
    status: i === 0 ? "disabled" : "enabled",
    departmentId: "team",
    departmentName: "Team",
    addedAt: "2026-01-01T12:00:00Z",
  }));
}

test("member pagination resets when the filter changes", async ({ page }) => {
  await workspace(page);
  await page.route("**/api/admin/members", (route) =>
    route.fulfill({ json: { members: staff(23) } }),
  );
  await page.goto("/admin/members");
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(10);
  await page.getByRole("combobox", { name: "每页人数" }).selectOption("20");
  await expect(rows).toHaveCount(20);
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(rows).toHaveCount(3);
  await page.locator("main input[type=search]").fill("test0@");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("Person 1");
  await expect(page.getByRole("button", { name: "上一页" })).toBeDisabled();
});

test("departments count descendants but expand direct members only", async ({
  page,
}) => {
  await workspace(page);
  const members = staff(7);
  members[6].departmentId = "qa";
  await page.route("**/api/admin/organization", (route) =>
    route.fulfill({
      json: {
        departments: [
          { id: "team", parentId: null, name: "Team", leaderId: null },
          { id: "qa", parentId: "team", name: "QA", leaderId: null },
        ],
        members,
      },
    }),
  );
  await page.goto("/admin/organization");
  await expect(page.locator('button.item[aria-label="Team"]')).toContainText(
    "7",
  );
  await expect(page.getByText("Person 6", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "展开全部 6 名成员" }).click();
  await expect(page.getByText("Person 6", { exact: true })).toBeVisible();
  await expect(page.getByText("Person 7", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "收起成员列表" }).click();
  await page.locator('button[aria-label="Team"][aria-expanded]').click();
  await expect(
    page.getByRole("button", { name: "QA", exact: true }),
  ).toHaveCount(0);
});

test("conversation preview shows partial usage and pages the full record separately", async ({
  page,
}) => {
  await workspace(page);
  const createdAt = "2026-01-01T12:00:00Z";
  const record = {
    id: projectId,
    title: "Review",
    userEmail: user.email,
    userName: user.name,
    createdAt,
    updatedAt: createdAt,
    status: "completed",
    messageCount: 52,
    models: ["request", "response"].map((source) => ({
      key: "example",
      name: "Sample LLM",
      providerName: "Provider",
      source,
    })),
    usage: {
      totalTokens: 1234,
      input: 1000,
      output: 234,
      cacheRead: 0,
      cacheWrite: 0,
    },
    unrecordedRuns: 1,
    usageRecordedMessages: 1,
    completedMessages: 2,
  };
  await page.route("**/api/admin/conversations**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("conversations"))
      return route.fulfill({
        json: { items: [record], page: 1, total: 1, projects: [], models: [] },
      });
    const n = Number(url.searchParams.get("page") || 1);
    return route.fulfill({
      json: {
        record,
        total: 52,
        page: n,
        messages: [
          {
            id: "reply",
            role: "assistant",
            createdAt,
            text:
              url.searchParams.get("preview") === "1"
                ? "Last reply"
                : "Transcript " + n,
          },
        ],
      },
    });
  });
  await page.goto("/admin/conversations");
  await expect(page.locator("tbody").getByText("Sample LLM")).toHaveCount(1);
  await page.getByRole("button", { name: "Review", exact: true }).click();
  const panel = page.locator(".conversation-detail");
  await expect(panel).toContainText("Last reply");
  await expect(panel).toContainText("部分记录");
  await panel.getByText("查看完整记录").click();
  const dialog = page.locator(".conversation-record");
  await expect(dialog).toContainText("Transcript 1");
  await dialog.getByRole("button", { name: "下一页" }).click();
  await expect(dialog).toContainText("Transcript 2");
  await expect(dialog.getByRole("button", { name: "下一页" })).toBeDisabled();
});

test("failed tasks show local schedule, error and chat result", async ({
  page,
}) => {
  await workspace(page);
  await page.route("**/api/scheduled-tasks", (route) =>
    route.fulfill({
      json: [
        {
          id: "task",
          taskType: "Report",
          prompt: "Summarize",
          enabled: true,
          status: "failed",
          schedule: { cron: "0 9 * * 1-5", timezone: "Asia/Shanghai" },
          chatId: projectId,
          errorMessage: "Model unavailable",
          nextRunAt: null,
        },
      ],
    }),
  );
  await page.goto("/scheduled-tasks");
  await expect(page.getByText(/工作日 09:00/)).toBeVisible();
  await expect(page.getByText("Model unavailable")).toBeVisible();
  await expect(page.getByRole("link", { name: "查看结果" })).toHaveAttribute(
    "href",
    "/chat/" + projectId,
  );
});

test("wide message tables scroll locally and use the bundled mono font for code", async ({
  page,
}) => {
  await workspace(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const text = [
    "| a | b | c | d | e |",
    "|---|---|---|---|---|",
    "| 1 | 2 | 3 | 4 | a,b |",
    "",
    "`const value = 42`",
  ].join("\n");
  await page.route("*://*/api/messages?*", (route) =>
    route.fulfill({
      json: {
        messages: [
          { id: "reply", role: "assistant", parts: [{ type: "text", text }] },
        ],
        myRole: "owner",
        isReadonly: false,
        participants: [],
        visibility: "private",
      },
    }),
  );
  await page.goto("/chat/" + projectId);
  const table = page.locator(".markdown-table");
  await expect(table.locator("td")).toHaveCount(5);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "复制表格" }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("1\t2\t3\t4\ta,b");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "下载表格为 CSV" }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toEqual("table.csv");
  expect(await readFile(await file.path(), "utf8")).toContain('1,2,3,4,"a,b"');
  expect(
    await table.evaluate((el) => el.scrollWidth > el.clientWidth),
  ).toBeTruthy();
  await expect(page.locator(".prose code")).toHaveCSS(
    "font-family",
    /Geist Mono/,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
