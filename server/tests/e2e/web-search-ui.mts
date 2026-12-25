// Actual chat search components with public fixture metadata; no real searches.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect } from "@playwright/test";
import tailwindcss from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";

const directory = await mkdtemp(join(tmpdir(), "web-search-ui-"));
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  if (pathname.startsWith("/api/favicon")) {
    response.writeHead(404).end();
    return;
  }
  const file =
    pathname === "/preview.js"
      ? "preview.js"
      : pathname === "/preview.css"
        ? "preview.css"
        : "index.html";
  response.setHeader(
    "Content-Type",
    file.endsWith("js")
      ? "text/javascript"
      : file.endsWith("css")
        ? "text/css"
        : "text/html"
  );
  response.end(await readFile(join(directory, file)));
});
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  await build({
    bundle: true,
    define: { "process.env": "{}", "process.env.NODE_ENV": '"development"' },
    entryPoints: ["tests/support/web-search-preview.tsx"],
    jsx: "automatic",
    outfile: join(directory, "preview.js"),
    platform: "browser",
  });
  const css = await postcss([tailwindcss()]).process(
    await readFile("app/globals.css", "utf8"),
    { from: "app/globals.css" }
  );
  await writeFile(join(directory, "preview.css"), css.css);
  await writeFile(
    join(directory, "index.html"),
    '<!doctype html><html lang="zh"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/preview.css"></head><body><div id="root"></div><script src="/preview.js"></script></body></html>'
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { height: 900, width: 1280 },
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const shots = process.env.PIWORK_SEARCH_SETTINGS_SCREENSHOT_DIR;
  if (shots) {
    await mkdir(shots, { recursive: true });
  }

  await page.goto(url);
  await expect(page.getByTestId("web-search-outcome")).toHaveCount(3);
  await expect(page.getByText("本次搜索未找到可引用的来源")).toBeVisible();
  await expect(page.getByText("本次联网搜索未完成")).toBeVisible();
  const trigger = page.getByRole("button", { name: "6个来源" });
  await trigger.click();
  const panel = page.getByTestId("web-search-sources-panel");
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("link")).toHaveCount(6);
  await expect(panel.getByText("发布日期未提供")).toHaveCount(5);
  await expect(
    panel.getByText("Official SDK documentation and event reference")
  ).toBeVisible();
  const filter = page.getByRole("searchbox");
  await filter.fill("SDK");
  await expect(panel.getByRole("link")).toHaveCount(1);
  await expect(panel.getByRole("link")).toHaveAttribute(
    "href",
    "https://pi.dev/docs/latest/sdk"
  );
  await expect(panel.getByRole("link")).toHaveAttribute("target", "_blank");
  await filter.fill("no-such-source");
  await expect(
    panel.getByText("没有匹配的来源，请尝试其他关键词。")
  ).toBeVisible();
  await filter.fill("");
  if (shots) {
    await page.screenshot({
      animations: "disabled",
      fullPage: true,
      path: join(shots, "chat-sources-desktop.png"),
    });
  }
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await page.setViewportSize({ height: 844, width: 390 });
  await trigger.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("searchbox")).toBeVisible();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    ),
    true
  );
  if (shots) {
    await page.screenshot({
      animations: "disabled",
      fullPage: true,
      path: join(shots, "chat-sources-mobile.png"),
    });
  }
  await page.getByRole("button", { exact: true, name: "关闭" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await page.goto(`${url}/?locale=en`);
  await expect(
    page.getByText("Searched the web; found 6 sources")
  ).toBeVisible();
  await expect(
    page.getByText("This web search did not complete")
  ).toBeVisible();
  assert.deepEqual(errors, []);
  console.log(
    "Chat search UX: durable outcomes, merged sources, source filtering, publication dates, link safety, keyboard/focus restoration, mobile sheet and English passed."
  );
} finally {
  await browser?.close();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await rm(directory, { force: true, recursive: true });
}
