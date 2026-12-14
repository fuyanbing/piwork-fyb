import { NextIntlClientProvider } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  collectSources,
  MessageSources,
  MessageSourcesContext,
  MessageSourcesPanel,
} from "../../components/chat/message-sources";
import { MessageWebSearch } from "../../components/chat/message-web-search";
import en from "../../i18n/messages/en.json";
import zh from "../../i18n/messages/zh.json";
import type { ChatMessage } from "../../lib/types";

const message: ChatMessage = {
  id: "search-preview",
  parts: [
    {
      sourceId: "legacy",
      title: "Pi SDK",
      type: "source-url",
      url: "https://pi.dev/docs/latest/sdk",
    },
    ...Array.from({ length: 6 }, (_, index) => ({
      data: {
        snippet:
          index === 0
            ? "Official SDK documentation and event reference"
            : `Public reference sample ${index + 1}`,
        sourceId: `source-${index}`,
        title: index === 0 ? "Pi SDK" : `Search source ${index + 1}`,
        url:
          index === 0
            ? "https://pi.dev/docs/latest/sdk"
            : `https://example.org/source-${index}`,
        ...(index === 0 ? { publishedAt: "2026-12-06" } : {}),
      },
      type: "data-web-source" as const,
    })),
  ],
  role: "assistant",
};

function Preview() {
  const [selection, setSelection] = useState<{
    messageId: string;
    trigger: HTMLButtonElement;
  } | null>(null);
  const toggleSources = useCallback(
    (messageId: string, trigger: HTMLButtonElement) =>
      setSelection((current) => (current ? null : { messageId, trigger })),
    []
  );
  const close = useCallback(() => setSelection(null), []);
  const context = useMemo(
    () => ({ activeMessageId: selection?.messageId, toggleSources }),
    [selection, toggleSources]
  );
  const locale =
    new URLSearchParams(location.search).get("locale") === "en" ? "en" : "zh";
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : zh}
      timeZone="Asia/Shanghai"
    >
      <MessageSourcesContext.Provider value={context}>
        <div className="flex h-dvh min-w-0 bg-background text-foreground">
          <main className="mx-auto w-full min-w-0 max-w-2xl space-y-4 p-6">
            <p className="text-xs text-muted-foreground">
              Interaction fixture — no real search requests
            </p>
            <MessageWebSearch
              search={{
                sourceCount: 6,
                status: "completed",
                toolCallId: "success",
              }}
            />
            <MessageSources message={message} />
            <MessageWebSearch
              search={{ sourceCount: 0, status: "empty", toolCallId: "empty" }}
            />
            <MessageWebSearch
              search={{
                sourceCount: 0,
                status: "failed",
                toolCallId: "failure",
              }}
            />
          </main>
          {selection ? (
            <MessageSourcesPanel
              messageId={message.id}
              onClose={close}
              overlay={innerWidth < 768}
              sources={collectSources(message.parts)}
              trigger={selection.trigger}
            />
          ) : null}
        </div>
      </MessageSourcesContext.Provider>
    </NextIntlClientProvider>
  );
}
const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing preview root");
}
createRoot(root).render(<Preview />);
