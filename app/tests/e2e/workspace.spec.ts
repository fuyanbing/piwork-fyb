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
    route.fulfill({ json: { roles: [role], members: [user] } }),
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
