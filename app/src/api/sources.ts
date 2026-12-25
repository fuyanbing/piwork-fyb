import type { MessagePart, ChatSource } from "../types/chat";

export function publicSourceUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2048) {
    return;
  }
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      /^[\d.]+$/.test(host) ||
      host.includes(":") ||
      !host.includes(".") ||
      /(^|\.)(localhost|local|internal|lan|home|test|invalid|example|onion)$/.test(
        host,
      ) ||
      host === "metadata.google.internal"
    ) {
      return;
    }
    return url.href;
  } catch {
    // Invalid URLs are omitted rather than surfaced as source links.
  }
}

export function collectSources(parts: MessagePart[]) {
  const map = new Map<string, ChatSource>();
  for (const part of parts) {
    const data =
      part.type === "source-url"
        ? part
        : part.type === "data-web-source"
          ? part.data
          : null;
    const url = publicSourceUrl(data?.url);
    if (!data || !url) continue;
    const previous = map.get(url);
    map.set(url, {
      url,
      title:
        previous?.title && previous.title !== url
          ? previous.title
          : String(data.title || url),
      snippet: previous?.snippet || String(part.data?.snippet || ""),
      publishedAt:
        previous?.publishedAt || String(part.data?.publishedAt || ""),
    });
  }
  return [...map.values()].slice(0, 50);
}
