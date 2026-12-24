import { defineStore } from "pinia";
import { apiFetch, createId } from "../api/client";
import type {
  ChatMessage,
  ChatSummary,
  MessageResponse,
  ModelCatalog,
  ModelInfo,
} from "../types/chat";

type ChatStatus = "ready" | "submitted" | "streaming" | "error";

function messageText(message: ChatMessage): string {
  return message.parts
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("");
}

export const useChatStore = defineStore("chat", {
  state: () => ({
    chats: [] as ChatSummary[],
    messages: [] as ChatMessage[],
    votes: [] as Array<{ chatId: string; messageId: string; isUpvoted: boolean }>,
    shareInfo: null as { isOwner: boolean; invite: { expiresAt: string } | null } | null,
    shareLink: "",
    models: [] as ModelInfo[],
    selectedModelId: "",
    defaultModelId: "",
    chatId: "",
    visibility: "private" as "private" | "public",
    isReadonly: false,
    status: "ready" as ChatStatus,
    loadingHistory: false,
    loadingMessages: false,
    error: "",
    abortController: null as AbortController | null,
  }),
  getters: {
    isBusy: (state) => state.status === "submitted" || state.status === "streaming",
    selectedModel: (state) => state.models.find((model) => model.id === state.selectedModelId),
  },
  actions: {
    async initialize() {
      await Promise.all([this.loadModels(), this.loadHistory()]);
    },

    async loadModels() {
      const catalog = await apiFetch<ModelCatalog>("/api/models");
      this.models = catalog.models ?? [];
      this.defaultModelId = catalog.defaultModelId || this.models[0]?.id || "";
      if (!this.selectedModelId || !this.models.some((m) => m.id === this.selectedModelId)) {
        this.selectedModelId = this.defaultModelId;
      }
    },

    async loadHistory() {
      this.loadingHistory = true;
      try {
        const result = await apiFetch<{ chats: ChatSummary[] }>("/api/history?limit=50");
        this.chats = result.chats || [];
      } finally {
        this.loadingHistory = false;
      }
    },

    async openChat(id: string) {
      this.abortController?.abort();
      this.chatId = id;
      this.messages = [];
      this.status = "ready";
      this.error = "";
      this.loadingMessages = true;
      try {
        const data = await apiFetch<MessageResponse>(`/api/messages?chatId=${encodeURIComponent(id)}`);
        this.messages = data.messages || [];
        this.votes = await apiFetch<Array<{ chatId: string; messageId: string; isUpvoted: boolean }>>("/api/vote?chatId=" + encodeURIComponent(id)).catch(() => []);
        this.shareInfo = await apiFetch<{ isOwner: boolean; invite: { expiresAt: string } | null }>("/api/chat/share?chatId=" + encodeURIComponent(id)).catch(() => null);
        this.visibility = data.visibility || "private";
        this.isReadonly = Boolean(data.isReadonly);
        if (!this.isReadonly) await this.resumeChat(id);
      } finally {
        this.loadingMessages = false;
      }
    },

    async resumeChat(id: string) {
      const response = await fetch(`/api/chat/${encodeURIComponent(id)}/stream`, {
        credentials: "include",
        headers: { Accept: "text/event-stream" },
      });
      if (response.status === 204 || !response.body) return;
      if (!response.ok) return;

      const assistant: ChatMessage = { id: "", role: "assistant", parts: [] };
      this.messages.push(assistant);
      this.status = "streaming";
      try {
        await this.consumeStream(response.body, assistant);
        const refreshed = await apiFetch<MessageResponse>("/api/messages?chatId=" + encodeURIComponent(id));
        this.messages = refreshed.messages || [];
        await this.loadHistory();
        if (!messageText(assistant).trim() && assistant.parts.length === 0) {
          this.messages = this.messages.filter((item) => item !== assistant);
        }
      } catch (cause) {
        this.error = cause instanceof Error ? cause.message : "恢复对话失败";
      } finally {
        this.status = "ready";
      }
    },

    newChat() {
      this.abortController?.abort();
      this.votes = [];
      this.shareInfo = null;
      this.shareLink = "";
      this.chatId = createId();
      this.messages = [];
      this.visibility = "private";
      this.isReadonly = false;
      this.status = "ready";
      this.error = "";
    },

    async send(text: string, attachments: Array<{ filename: string; mediaType: string; url: string }> = []) {
      const content = text.trim();
      if ((!content && attachments.length === 0) || this.isBusy || this.isReadonly) return;
      if (!this.selectedModelId) {
        this.error = "当前账号没有可用模型，请先配置模型。";
        return;
      }

      const id = this.chatId || createId();
      this.chatId = id;
      const userMessage: ChatMessage = {
        id: createId(),
        role: "user",
        parts: [
          ...(content ? [{ type: "text" as const, text: content }] : []),
          ...attachments.map((file) => ({ type: "file" as const, ...file })),
        ],
      };
      this.messages.push(userMessage);
      const assistantMessage: ChatMessage = {
        id: "",
        role: "assistant",
        parts: [{ type: "text", text: "" }],
      };
      this.messages.push(assistantMessage);
      this.status = "submitted";
      this.error = "";

      const controller = new AbortController();
      this.abortController = controller;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          credentials: "include",
          signal: controller.signal,
          headers: {
            Accept: "text/event-stream",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id,
            message: userMessage,
            selectedChatModel: this.selectedModelId,
            selectedVisibilityType: this.visibility,
          }),
        });

        if (!response.ok) {
          let message = `发送失败（HTTP ${response.status}）`;
          try {
            const body = await response.json();
            message = body.error || body.message || message;
          } catch { /* non-JSON error response */ }
          throw new Error(message);
        }
        if (!response.body) throw new Error("服务器没有返回消息流");

        this.status = "streaming";
        await this.consumeStream(response.body, assistantMessage);
        if (!messageText(assistantMessage).trim()) {
          this.messages = this.messages.filter((item) => item !== assistantMessage);
        }
        await this.loadHistory();
        this.shareInfo = await apiFetch<{ isOwner: boolean; invite: { expiresAt: string } | null }>("/api/chat/share?chatId=" + encodeURIComponent(id)).catch(() => null);
      } catch (cause) {
        if (!controller.signal.aborted) {
          this.status = "error";
          this.error = cause instanceof Error ? cause.message : "消息发送失败";
        }
      } finally {
        if (this.abortController === controller) this.abortController = null;
        if (this.status !== "error") this.status = "ready";
      }
    },

    async consumeStream(body: ReadableStream<Uint8Array>, assistant: ChatMessage) {
      const reader = body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const handleFrame = (frame: string) => {
        const dataLines = frame.split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trim());
        if (!dataLines.length) return;
        const raw = dataLines.join("\n");
        if (!raw || raw === "[DONE]") return;

        let chunk: Record<string, unknown>;
        try { chunk = JSON.parse(raw) as Record<string, unknown>; }
        catch { return; }

        const type = String(chunk.type || "");
        if (type === "start" && typeof chunk.messageId === "string") assistant.id = chunk.messageId;
        if (type === "error") throw new Error(String(chunk.errorText || "Agent 执行失败"));
        if (type === "start" && typeof chunk.messageId === "string") {
          assistant.id = chunk.messageId;
          return;
        }
        if (type === "text-start") {
          if (!assistant.parts.some((part) => part.type === "text")) {
            assistant.parts.push({ type: "text", text: "" });
          }
          return;
        }
        if (type === "text-delta" && typeof chunk.delta === "string") {
          const part = [...assistant.parts].reverse().find((item) => item.type === "text") as
            | { type: "text"; text: string } | undefined;
          if (part) part.text += chunk.delta;
          else assistant.parts.push({ type: "text", text: chunk.delta });
          return;
        }
        if (type === "text" && typeof chunk.delta === "string") {
          const part = [...assistant.parts].reverse().find((item) => item.type === "text") as
            | { type: "text"; text: string } | undefined;
          if (part) part.text += chunk.delta;
          else assistant.parts.push({ type: "text", text: chunk.delta });
          return;
        }
        if (type.startsWith("data-") && chunk.data !== undefined) {
          assistant.parts.push({ type, data: chunk.data });
          return;
        }
        if (type.startsWith("reasoning-")) {
          const reasoningId = String(chunk.id || "reasoning");
          let reasoningPart = assistant.parts.find((part) =>
            part.type === "reasoning" && (part as Record<string, unknown>).id === reasoningId
          ) as Record<string, unknown> | undefined;
          if (!reasoningPart) {
            reasoningPart = { type: "reasoning", id: reasoningId, text: "", state: "streaming" };
            assistant.parts.push(reasoningPart as ChatMessage["parts"][number]);
          }
          if (type === "reasoning-delta") {
            reasoningPart.text = String(reasoningPart.text || "") + String(chunk.delta || "");
          } else if (type === "reasoning-end") {
            reasoningPart.state = "done";
            if (typeof chunk.durationMs === "number") reasoningPart.durationMs = chunk.durationMs;
          }
          return;
        }
        if (type.startsWith("tool-")) {
          const toolCallId = String(chunk.toolCallId || "");
          const toolName = String(chunk.toolName || "tool");
          let toolPart = assistant.parts.find((part) =>
            (part as Record<string, unknown>).toolCallId === toolCallId && toolCallId
          ) as Record<string, unknown> | undefined;
          if (!toolPart) {
            toolPart = { type: "tool-" + toolName, toolCallId, toolName, state: "input-streaming" };
            assistant.parts.push(toolPart as ChatMessage["parts"][number]);
          }
          if (type === "tool-input-start") {
            Object.assign(toolPart, { type: "tool-" + toolName, toolName, state: "input-streaming" });
          } else if (type === "tool-input-delta") {
            toolPart.inputText = String(toolPart.inputText || "") + String(chunk.inputTextDelta || "");
          } else if (type === "tool-input-available") {
            Object.assign(toolPart, { input: chunk.input, state: "input-available" });
          } else if (type === "tool-approval-request") {
            const approval = chunk.approval && typeof chunk.approval === "object"
              ? chunk.approval as Record<string, unknown>
              : { id: chunk.approvalId };
            Object.assign(toolPart, { approval, state: "approval-requested" });
          } else if (type === "tool-output-available") {
            Object.assign(toolPart, { output: chunk.output, state: "output-available" });
          } else if (type === "tool-output-error") {
            Object.assign(toolPart, { errorText: chunk.errorText, state: "output-error" });
          } else if (type === "tool-output-denied") {
            Object.assign(toolPart, { state: "output-denied" });
          }
          return;
        }
        if (type.startsWith("reasoning-") || type === "source-url" || type === "file") {
          assistant.parts.push({ ...chunk, type });
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
          let boundary = buffer.indexOf("\n\n");
          while (boundary !== -1) {
            handleFrame(buffer.slice(0, boundary));
            buffer = buffer.slice(boundary + 2);
            boundary = buffer.indexOf("\n\n");
          }
        }
        buffer += decoder.decode();
        if (buffer.trim()) handleFrame(buffer);
      } finally {
        reader.releaseLock();
      }
    },

    async createShareLink() {
      if (!this.chatId) return "";
      const info = this.shareInfo ?? await apiFetch<{ isOwner: boolean; invite: { expiresAt: string } | null }>("/api/chat/share?chatId=" + encodeURIComponent(this.chatId));
      if (!info.isOwner) throw new Error("只有对话所有者可以生成分享链接");
      const created = await apiFetch<{ token: string | null }>("/api/chat/share", {
        method: "POST",
        body: JSON.stringify({ chatId: this.chatId, ...(info.invite ? { regenerate: true } : {}) }),
      });
      if (!created.token) throw new Error("分享链接未能生成");
      this.shareLink = window.location.origin + "/chat/" + encodeURIComponent(this.chatId) + "/join?t=" + encodeURIComponent(created.token);
      this.shareInfo = await apiFetch("/api/chat/share?chatId=" + encodeURIComponent(this.chatId));
      return this.shareLink;
    },

    async forkCurrentChat(token?: string) {
      if (!this.chatId) return "";
      const result = await apiFetch<{ id: string; chatId?: string }>("/api/chat/fork", {
        method: "POST",
        body: JSON.stringify({ chatId: this.chatId, ...(token ? { token } : {}) }),
      });
      return result.id || result.chatId || "";
    },

    async renameChat(id: string, title: string) {
      await apiFetch("/api/chat", { method: "PATCH", body: JSON.stringify({ id, title }) });
      const item = this.chats.find((chat) => chat.id === id);
      if (item) item.title = title;
    },
    async deleteChat(id: string) {
      await apiFetch("/api/chat?id=" + encodeURIComponent(id), { method: "DELETE" });
      this.chats = this.chats.filter((chat) => chat.id !== id);
      if (this.chatId === id) this.newChat();
    },

    async deleteTrailingMessages(messageId: string) {
      await apiFetch("/api/messages?id=" + encodeURIComponent(messageId), { method: "DELETE" });
      const index = this.messages.findIndex((message) => message.id === messageId);
      if (index >= 0) {
        const removedIds = new Set(this.messages.slice(index).map((message) => message.id));
        this.messages = this.messages.slice(0, index);
        this.votes = this.votes.filter((vote) => !removedIds.has(vote.messageId));
      }
    },

    async voteMessage(messageId: string, type: "up" | "down") {
      if (!this.chatId) return;
      await apiFetch("/api/vote", {
        method: "PATCH",
        body: JSON.stringify({ chatId: this.chatId, messageId, type }),
      });
      this.votes = [
        ...this.votes.filter((vote) => vote.messageId !== messageId),
        { chatId: this.chatId, messageId, isUpvoted: type === "up" },
      ];
    },

    async respondToolApproval(toolCallId: string, approved: boolean) {
      const assistant = [...this.messages].reverse().find((item) => item.role === "assistant");
      const part = assistant?.parts.find((item) =>
        (item as Record<string, unknown>).toolCallId === toolCallId
      ) as Record<string, unknown> | undefined;
      const approval = part?.approval as Record<string, unknown> | undefined;
      if (!assistant || !part || !approval?.id || this.isBusy) return;
      Object.assign(part, {
        state: approved ? "approval-responded" : "output-denied",
        approval: { ...approval, approved, ...(approved ? {} : { reason: "用户拒绝了此操作" }) },
      });
      this.status = "submitted";
      this.error = "";
      const controller = new AbortController();
      this.abortController = controller;
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          credentials: "include",
          signal: controller.signal,
          headers: { Accept: "text/event-stream", "Content-Type": "application/json" },
          body: JSON.stringify({
            id: this.chatId,
            messages: this.messages,
            selectedChatModel: this.selectedModelId,
            selectedVisibilityType: this.visibility,
          }),
        });
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.error || "工具审批提交失败");
        }
        if (!response.body) throw new Error("服务器没有返回消息流");
        this.status = "streaming";
        await this.consumeStream(response.body, assistant);
        await this.loadHistory();
      } catch (cause) {
        if (!controller.signal.aborted) {
          this.status = "error";
          this.error = cause instanceof Error ? cause.message : "工具审批提交失败";
        }
      } finally {
        if (this.abortController === controller) this.abortController = null;
        if (this.status !== "error") this.status = "ready";
      }
    },

    async stop() {
      if (!this.chatId) return;
      this.abortController?.abort();
      try {
        await apiFetch(`/api/chat/${encodeURIComponent(this.chatId)}/stop`, { method: "POST" });
      } catch (cause) {
        this.error = cause instanceof Error ? cause.message : "停止请求失败";
      }
      this.status = "ready";
    },
  },
});
