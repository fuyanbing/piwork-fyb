import type { LibraryFile } from "../types/library";
import { artifactReader, type Artifact } from "../api/artifacts";
import { defineStore } from "pinia";
import { reactive } from "vue";
import { apiFetch, createId } from "../api/client";
import { consume, type Cursor } from "../api/stream";
import { request, report } from "../composables/actions";
import { t } from "../i18n";
import type {
  ChatMessage,
  ChatSummary,
  ChatFile,
  MessageResponse,
  ModelCatalog,
  ModelInfo,
  Participant,
} from "../types/chat";

type Vote = { messageId: string; isUpvoted: boolean };
type Status = "ready" | "streaming" | "submitted";
type History = { chats: ChatSummary[]; hasMore: boolean };

export const useChatStore = defineStore("chat", {
  state: () => ({
    taskAttachments: [] as (File | LibraryFile)[],
    artifact: undefined as Artifact | undefined,
    chats: [] as ChatSummary[],
    messages: [] as ChatMessage[],
    votes: [] as Vote[],
    participants: [] as Participant[],
    isOwner: false,
    isReadonly: false,
    visibility: "private" as "private" | "public",
    models: [] as ModelInfo[],
    selectedModelId: "",
    allowSwitch: true,
    loadedModels: false,
    chatId: "",
    status: "ready" as Status,
    notice: "",
    error: "",
    hasMore: false,
    loadingHistory: false,
    loadingMessages: false,
    abortController: null as AbortController | null,
  }),
  getters: {
    isBusy: (state) => state.status !== "ready",
    selectedModel: (state) =>
      state.models.find((model) => model.id === state.selectedModelId),
  },
  actions: {
    async loadModels() {
      const catalog = await apiFetch<ModelCatalog>("/api/models");
      this.models = catalog.models || [];
      this.allowSwitch = catalog.allowSwitch;
      const saved = this.selectedModelId || localStorage.getItem("chat-model");
      this.selectedModelId =
        this.allowSwitch && this.models.some((m) => m.id === saved)
          ? saved!
          : catalog.defaultModelId || this.models[0]?.id || "";
      this.loadedModels = true;
    },
    async loadHistory(append = false) {
      if (append && (!this.hasMore || this.loadingHistory)) return;
      this.loadingHistory = true;
      try {
        const query = append ? "&ending_before=" + this.chats.at(-1)?.id : "";
        const data = await apiFetch<History>("/api/history?limit=50" + query);
        this.chats = append ? [...this.chats, ...data.chats] : data.chats;
        this.hasMore = data.hasMore;
      } finally {
        this.loadingHistory = false;
      }
    },
    moreHistory(event: Event) {
      const el = event.target as HTMLElement;
      if (el.scrollHeight - el.clientHeight - el.scrollTop < 64)
        void this.loadHistory(true).catch(report);
    },
    newChat(id = createId()) {
      this.abortController?.abort();
      this.abortController = null;
      this.artifact = undefined;
      this.chatId = id;
      this.messages = [];
      this.participants = [];
      this.votes = [];
      this.isReadonly = false;
      this.isOwner = false;
      this.loadingMessages = false;
      this.status = "ready";
      this.notice = "";
      this.error = "";
      this.visibility = "private";
    },
    async openChat(id: string) {
      this.newChat(id);
      this.loadingMessages = true;
      const controller = new AbortController();
      this.abortController = controller;
      try {
        const [data, votes] = await Promise.all([
          apiFetch<MessageResponse>(
            "/api/messages?chatId=" + encodeURIComponent(id),
            { signal: controller.signal },
          ),
          apiFetch<Vote[]>("/api/vote?chatId=" + encodeURIComponent(id), {
            signal: controller.signal,
          }).catch(() => []),
        ]);
        if (controller.signal.aborted) return;
        this.messages = data.messages;
        this.votes = votes;
        this.isOwner = data.myRole === "owner";
        this.participants = data.participants || [];
        this.visibility = data.visibility;
        this.isReadonly = data.isReadonly;
        this.loadingMessages = false;
        if (!this.isReadonly && data.myRole) await this.run();
      } catch (e) {
        if (!controller.signal.aborted) {
          this.isReadonly = true;
          this.error =
            e instanceof Error ? e.message : t("chat.failedExecuteAction");
        }
      } finally {
        if (this.abortController === controller) this.abortController = null;
        if (this.chatId === id) this.loadingMessages = false;
      }
    },
    async send(text: string, attachments: ChatFile[]) {
      if (
        this.isBusy ||
        this.isReadonly ||
        !this.selectedModelId ||
        (!text.trim() && !attachments.length)
      )
        return;
      const message: ChatMessage = {
        role: "user",
        id: createId(),
        parts: [
          ...(text.trim() ? [{ type: "text", text: text.trim() }] : []),
          ...attachments.map((f) => ({ type: "file", ...f })),
        ],
      };
      this.messages.push(message);
      await this.run({ message });
    },
    async run(
      payload?: { message: ChatMessage } | { messages: ChatMessage[] },
      continuation?: ChatMessage,
    ) {
      const id = this.chatId;
      const controller = new AbortController();
      this.abortController = controller;
      this.status = "submitted";
      this.notice = "";
      this.error = "";
      const assistant =
        continuation ||
        reactive<ChatMessage>({ role: "assistant", id: "", parts: [] });
      const receiveArtifact = artifactReader(
        (doc) => {
          if (!controller.signal.aborted) this.artifact = doc;
        },
        () => (controller.signal.aborted ? undefined : this.artifact),
      );
      let cursor: Cursor | undefined;
      const resume = () =>
        fetch(
          "/api/chat/" +
            encodeURIComponent(id) +
            "/stream" +
            (cursor
              ? "?" +
                new URLSearchParams({
                  runId: cursor.runId,
                  cursor: String(cursor.seq),
                })
              : ""),
          { signal: controller.signal, credentials: "include" },
        );
      try {
        let response = payload
          ? await fetch("/api/chat", {
              method: "POST",
              credentials: "include",
              signal: controller.signal,
              headers: {
                Accept: "text/event-stream",
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                id,
                ...payload,
                selectedChatModel: this.selectedModelId,
                selectedVisibilityType: this.visibility,
              }),
            })
          : await resume();
        if (response.status === 204 || controller.signal.aborted) return;
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(
            data.message || data.error || t("chat.failedExecuteAction"),
          );
        }
        if (!continuation) this.messages.push(assistant);
        this.status = "streaming";
        const read = async () => {
          if (!response.body) throw new Error(t("chat.failedExecuteAction"));
          await consume(
            response.body,
            assistant,
            (value) => {
              cursor = value;
            },
            (status) => {
              if (!controller.signal.aborted) this.notice = status;
            },
            receiveArtifact,
          );
        };
        try {
          await read();
        } catch (e) {
          if (!cursor || controller.signal.aborted || !(e instanceof TypeError))
            throw e;
          response = await resume();
          if (!response.ok) throw e;
          if (response.status !== 204) await read();
        }
        if (controller.signal.aborted) return;
        if (!payload || !assistant.parts.length || !this.isOwner) {
          const data = await apiFetch<MessageResponse>(
            "/api/messages?chatId=" + id,
            { signal: controller.signal },
          );
          if (controller.signal.aborted) return;
          if (
            data.messages.length &&
            !assistant.parts.some((p) => p.state === "approval-requested") &&
            (!assistant.parts.length ||
              data.messages.at(-1)?.id === assistant.id)
          )
            this.messages = data.messages;
          this.participants = data.participants || [];
          this.isOwner = data.myRole === "owner";
        }
        await this.loadHistory();
      } catch (e) {
        if (!controller.signal.aborted)
          this.error =
            e instanceof Error ? e.message : t("chat.failedExecuteAction");
      } finally {
        if (this.abortController === controller) {
          if (this.artifact?.streaming) this.artifact = undefined;
          if (!assistant.parts.length && !continuation)
            this.messages = this.messages.filter((m) => m !== assistant);
          this.abortController = null;
          this.status = "ready";
          this.notice = "";
        }
      }
    },
    async respondToolApproval(toolCallId: string, approved: boolean) {
      const assistant = this.messages.at(-1);
      const part = assistant?.parts.find((p) => p.toolCallId === toolCallId);
      if (
        this.isReadonly ||
        this.isBusy ||
        assistant?.role !== "assistant" ||
        part?.state !== "approval-requested" ||
        !part.approval
      )
        return;
      part.state = approved ? "approval-responded" : "output-denied";
      part.approval.approved = approved;
      await this.run({ messages: this.messages }, assistant);
      if (this.error) {
        part.state = "approval-requested";
        delete part.approval.approved;
      }
    },
    async stop() {
      const id = this.chatId;
      this.abortController?.abort();
      await request("/api/chat/" + id + "/stop", "POST");
    },
    async renameChat(id: string, title: string) {
      await request("/api/chat", "PATCH", { id, title });
      const item = this.chats.find((c) => c.id === id);
      if (item) item.title = title;
    },
    async deleteChat(id: string, deleteFiles = false) {
      await request(
        "/api/chat?id=" + id + "&deleteFiles=" + deleteFiles,
        "DELETE",
      );
      this.chats = this.chats.filter((c) => c.id !== id);
      if (id === this.chatId) this.newChat();
    },
    async truncate(messageId: string) {
      const id = this.chatId;
      await request(
        "/api/messages?id=" + encodeURIComponent(messageId),
        "DELETE",
      );
      if (id !== this.chatId) return;
      const index = this.messages.findIndex((m) => m.id === messageId);
      if (index >= 0) this.messages.splice(index);
    },
    async voteMessage(messageId: string, type: "up" | "down") {
      const chatId = this.chatId;
      await request("/api/vote", "PATCH", { chatId, messageId, type });
      if (this.chatId === chatId)
        this.votes = [
          ...this.votes.filter((v) => v.messageId !== messageId),
          { messageId, isUpvoted: type === "up" },
        ];
    },
  },
});
