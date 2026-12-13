import assert from "node:assert/strict";
import test from "node:test";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { collectSources } from "@/components/chat/message-sources";
import { MessageWebSearch } from "@/components/chat/message-web-search";
import en from "@/i18n/messages/en.json";
import zh from "@/i18n/messages/zh.json";
import type { ChatMessage } from "@/lib/types";

test("a legacy source followed by rich metadata keeps its snippet and date", () => {
  const parts: ChatMessage["parts"] = [
    {
      sourceId: "legacy",
      title: "Pi",
      type: "source-url",
      url: "https://pi.dev/",
    },
    {
      data: {
        publishedAt: "2026-12-06",
        snippet: "Official documentation",
        sourceId: "rich",
        title: "Pi",
        url: "https://pi.dev/",
      },
      type: "data-web-source",
    },
    {
      data: { sourceId: "duplicate", title: "Pi", url: "https://pi.dev/" },
      type: "data-web-source",
    },
    {
      sourceId: "bad",
      title: "Bad",
      type: "source-url",
      url: "javascript:alert(1)",
    },
  ];
  assert.deepEqual(collectSources(parts), [
    {
      publishedAt: "2026-12-06",
      snippet: "Official documentation",
      title: "Pi",
      url: "https://pi.dev/",
    },
  ]);
});

test("search outcomes have distinct localized states and useful next actions", () => {
  for (const [locale, messages, expected] of [
    ["zh", zh, ["找到 2 个来源", "未找到可引用", "联网搜索未完成"]],
    ["en", en, ["found 2 sources", "No citable sources", "did not complete"]],
  ] as const) {
    for (const [index, status] of (
      ["completed", "empty", "failed"] as const
    ).entries()) {
      const html = renderToStaticMarkup(
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone="Asia/Shanghai"
        >
          <MessageWebSearch
            search={{
              sourceCount: status === "completed" ? 2 : 0,
              status,
              toolCallId: "tc",
            }}
          />
        </NextIntlClientProvider>
      );
      assert.ok(html.includes(expected[index]));
      assert.ok(html.includes('role="status"'));
      assert.ok(!html.includes("provider-private-payload"));
    }
  }
});
