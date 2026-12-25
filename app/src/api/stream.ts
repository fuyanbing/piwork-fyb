import type { ChatMessage, MessagePart } from "../types/chat";
import { t } from "../i18n";
export type Cursor = { runId: string; seq: number };
export async function consume(
  body: ReadableStream<Uint8Array>,
  assistant: ChatMessage,
  onCursor: (value: Cursor) => void,
  onStatus: (value: string) => void,
  onArtifact: (type: string, value: unknown) => void,
) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  function handle(frame: string) {
    const raw = frame
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    if (!raw || raw === "[DONE]") return;
    const chunk = JSON.parse(raw);
    const { type, id, data, toolCallId } = chunk;
    const parts = assistant.parts;
    if (type.startsWith("data-")) onArtifact(type, data);
    if (type === "start") {
      if (chunk.messageId) assistant.id = chunk.messageId;
      return;
    }
    if (type === "error")
      throw new Error(chunk.errorText || t("chat.failedExecuteAction"));
    if (type === "data-runtime-cursor") {
      onCursor(data);
      return;
    }
    if (type === "data-tool-status" || type === "data-waiting-status") {
      onStatus(data.message || t("chat.waiting"));
      return;
    }
    if (type === "data-reasoning-timing") {
      const p = parts.find((p) => p.type === "reasoning" && p.id === data.id);
      if (p && data.phase === "start") p.startedAt = data.at;
      if (p?.startedAt && data.phase === "end")
        p.durationMs = data.at - p.startedAt;
      return;
    }
    if (type.startsWith("text-") || type.startsWith("reasoning-")) {
      const kind = type.startsWith("text-") ? "text" : "reasoning";
      let p = parts.find((p) => p.type === kind && p.id === id);
      if (!p) {
        parts.push({ type: kind, id, text: "", state: "streaming" });
        p = parts[parts.length - 1];
      }
      if (type.endsWith("-delta")) {
        p.text = (p.text || "") + chunk.delta;
        onStatus("");
      }
      if (type.endsWith("-end")) p.state = "done";
      return;
    }
    if (type.startsWith("tool-") && toolCallId) {
      let p = parts.find((p) => p.toolCallId === toolCallId);
      if (!p) {
        parts.push({
          type: "tool-" + chunk.toolName,
          toolCallId,
          toolName: chunk.toolName,
          state: "input-streaming",
        });
        p = parts[parts.length - 1];
      }
      switch (type) {
        case "tool-input-delta":
          p.inputText = (p.inputText || "") + chunk.inputTextDelta;
          break;
        case "tool-input-available":
          p.input = chunk.input;
          p.state = "input-available";
          break;
        case "tool-approval-request":
          p.approval = chunk.approval || { id: chunk.approvalId };
          p.state = "approval-requested";
          break;
        case "tool-output-available":
          p.output = chunk.output;
          p.state = "output-available";
          onArtifact(p.type, p.output);
          break;
        case "tool-output-denied":
          p.state = "output-denied";
          break;
        case "tool-output-error":
          p.errorText = chunk.errorText;
          p.state = "output-error";
          break;
      }
      return;
    }
    if (
      !chunk.transient &&
      (type.startsWith("data-") || type === "source-url" || type === "file")
    )
      parts.push(chunk as MessagePart);
  }
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const frames = (buffer + value).split(/\r?\n\r?\n/);
      buffer = frames.pop() || "";
      for (const frame of frames) handle(frame);
    }
    if (buffer.trim()) handle(buffer);
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
