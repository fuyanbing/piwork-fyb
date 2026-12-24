<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { useSessionStore } from "../stores/session";
import { useChatStore } from "../stores/chat";
import type { ChatMessage, ChatSummary } from "../types/chat";

const router = useRouter();
const route = useRoute();
const session = useSessionStore();
const chat = useChatStore();
const draft = ref("");
const selectedFiles = ref<File[]>([]);
const pendingAttachments = ref<Array<{ filename: string; mediaType: string; url: string }>>([]);
const fileInput = ref<HTMLInputElement | null>(null);
const actionNotice = ref("");
const historyQuery = ref("");
const searchResults = ref<ChatSummary[]>([]);
const searchingHistory = ref(false);
const chatIdFromRoute = computed(() => typeof route.params.id === "string" ? route.params.id : "");

function messageText(message: ChatMessage) {
  return message.parts.filter((part) => part.type === "text").map((part) => (part as { text: string }).text).join("\n");
}
async function copyMessage(message: ChatMessage) {
  const text = messageText(message);
  if (!text) return;
  try { await navigator.clipboard.writeText(text); } catch { chat.error = "复制失败，请检查浏览器剪贴板权限"; }
}
async function voteMessage(messageId: string, type: "up" | "down") {
  try { await chat.voteMessage(messageId, type); }
  catch (cause) { chat.error = cause instanceof Error ? cause.message : "评价提交失败"; }
}
function renderMarkdown(message: ChatMessage) {
  const raw = message.parts
    .filter((part) => part.type === "text")
    .map((part) => (part as { text: string }).text)
    .join("");
  return DOMPurify.sanitize(marked.parse(raw, { async: false }) as string);
}
function extraParts(message: ChatMessage) {
  return message.parts.filter((part) => part.type !== "text" && part.type !== "file" && part.type !== "reasoning" && part.type !== "source-url" && part.type !== "data-web-source" && part.type !== "data-delivered-file" && part.type !== "data-runtime-cursor" && part.type !== "data-reasoning-timing");
}
function fileParts(message: ChatMessage) {
  return message.parts.filter((part) => part.type === "file").map((part) => part as { type: "file"; filename?: string; url: string; mediaType: string });
}
function reasoningParts(message: ChatMessage) {
  return message.parts.filter((part) => part.type === "reasoning") as Array<{ type: "reasoning"; text: string; state?: string; durationMs?: number }>;
}
function sourceParts(message: ChatMessage) {
  return message.parts.flatMap((part) => {
    const raw = part as Record<string, unknown>;
    const data = raw.data && typeof raw.data === "object" ? raw.data as Record<string, unknown> : raw;
    const url = typeof data.url === "string" ? data.url : "";
    if (!url.startsWith("https://") && !url.startsWith("http://")) return [];
    return [{ url, title: String(data.title || url), snippet: typeof data.snippet === "string" ? data.snippet : "" }];
  }).filter((part) => part.url);
}
function deliveredFiles(message: ChatMessage) {
  return message.parts.filter((part) => part.type === "data-delivered-file").map((part) => {
    const data = (part as Record<string, unknown>).data as Record<string, unknown>;
    return { url: String(data.url || ""), name: String(data.filename || "下载文件"), contentType: String(data.contentType || "") };
  }).filter((file) => file.url.startsWith("/") || file.url.startsWith("https://") || file.url.startsWith("http://"));
}
function approvalParts(message: ChatMessage) {
  return message.parts.filter((part) => (part as Record<string, unknown>).state === "approval-requested") as Array<{ type: string; toolCallId: string; toolName?: string; approval: { id: string } }>;
}
function onFilesSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files || []);
  selectedFiles.value = [...selectedFiles.value, ...files].slice(0, 5);
  input.value = "";
}
function extraLabel(part: Record<string, unknown>) {
  const data = (part.data && typeof part.data === "object" ? part.data : part) as Record<string, unknown>;
  return String(data.message || data.title || data.toolName || part.type || "Agent event");
}
async function send() {
  const text = draft.value;
  if ((!text.trim() && selectedFiles.value.length === 0 && pendingAttachments.value.length === 0) || chat.isBusy) return;
  if (!chat.chatId) {
    chat.newChat();
    await router.replace({ name: "chat", params: { id: chat.chatId } });
  }
  const uploaded: Array<{ filename: string; mediaType: string; url: string }> = [];
  try {
    for (const file of selectedFiles.value) {
      const form = new FormData();
      form.append("file", file);
      form.append("chatId", chat.chatId);
      const response = await fetch("/api/files/upload", { method: "POST", credentials: "include", body: form });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || ("上传失败：" + file.name));
      uploaded.push({ filename: result.name || file.name, mediaType: result.contentType || file.type, url: result.url });
    }
  } catch (cause) {
    chat.error = cause instanceof Error ? cause.message : "附件上传失败";
    return;
  }
  draft.value = "";
  selectedFiles.value = [];
  const attachments = [...pendingAttachments.value, ...uploaded];
  pendingAttachments.value = [];
  await chat.send(text, attachments);
}
async function newChat() {
  pendingAttachments.value = [];
  selectedFiles.value = [];
  draft.value = "";
  chat.newChat();
  await router.push({ name: "chat", params: { id: chat.chatId } });
}
async function searchHistory() {
  if (!historyQuery.value.trim()) { searchResults.value = []; return; }
  searchingHistory.value = true;
  try { const result = await fetch("/api/history/search?q=" + encodeURIComponent(historyQuery.value.trim()), { credentials: "include" }).then(async (response) => { if (!response.ok) throw new Error("搜索失败"); return response.json(); });
    searchResults.value = result.chats || []; }
  catch (cause) { chat.error = cause instanceof Error ? cause.message : "搜索失败"; }
  finally { searchingHistory.value = false; }
}
async function renameChat(item: ChatSummary) {
  const title = window.prompt("输入新的对话标题", item.title || "");
  if (!title?.trim() || title.trim() === item.title) return;
  try { await chat.renameChat(item.id, title.trim()); }
  catch (cause) { chat.error = cause instanceof Error ? cause.message : "重命名失败"; }
}
async function deleteChat(item: ChatSummary) {
  if (!window.confirm("确定删除这个对话吗？")) return;
  const wasCurrent = chat.chatId === item.id;
  try {
    await chat.deleteChat(item.id);
    if (wasCurrent) await router.replace({ name: "chat", params: { id: chat.chatId } });
  } catch (cause) { chat.error = cause instanceof Error ? cause.message : "删除对话失败"; }
}
async function openChat(id: string) {
  await router.push({ name: "chat", params: { id } });
}
async function editMessage(message: ChatMessage) {
  if (!chat.shareInfo?.isOwner || chat.isBusy) return;
  try {
    const files = fileParts(message).map((file) => ({ filename: file.filename || "附件", mediaType: file.mediaType, url: file.url }));
    await chat.deleteTrailingMessages(message.id);
    draft.value = messageText(message);
    pendingAttachments.value = files;
  } catch (cause) {
    chat.error = cause instanceof Error ? cause.message : "编辑消息失败";
  }
}
async function regenerateLast() {
  if (!chat.shareInfo?.isOwner || chat.isBusy) return;
  const lastUser = [...chat.messages].reverse().find((message) => message.role === "user");
  if (!lastUser) return;
  try {
    const text = messageText(lastUser);
    const files = fileParts(lastUser).map((file) => ({ filename: file.filename || "附件", mediaType: file.mediaType, url: file.url }));
    await chat.deleteTrailingMessages(lastUser.id);
    await chat.send(text, files);
  } catch (cause) {
    chat.error = cause instanceof Error ? cause.message : "重新生成失败";
  }
}
async function shareChat() {
  try {
    const url = await chat.createShareLink();
    await navigator.clipboard.writeText(url);
    actionNotice.value = "分享链接已复制；重新生成会使旧链接失效。";
  } catch (cause) {
    chat.error = cause instanceof Error ? cause.message : "分享链接生成失败";
  }
}
async function forkChat() {
  try {
    const token = typeof route.query.t === "string" ? route.query.t : undefined;
    const id = await chat.forkCurrentChat(token);
    if (id) await router.push({ name: "chat", params: { id } });
  } catch (cause) {
    chat.error = cause instanceof Error ? cause.message : "Fork 对话失败";
  }
}
async function signOut() {
  await session.signOut();
  await router.replace({ name: "login" });
}
onMounted(async () => {
  await chat.initialize();
  if (chatIdFromRoute.value) await chat.openChat(chatIdFromRoute.value);
});
watch(chatIdFromRoute, async (id, oldId) => {
  if (id && id !== oldId && id !== chat.chatId) await chat.openChat(id);
  if (!id && oldId) chat.newChat();
});
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="/" @click.prevent="newChat"><span class="brand-mark small">π</span> PiWork</a>
      <button class="new-chat-button" type="button" @click="newChat">＋ 新建对话</button>
      <div class="sidebar-section-title">最近对话</div>
      <form class="history-search" @submit.prevent="searchHistory"><input v-model="historyQuery" placeholder="搜索对话…" /><button type="submit" :disabled="searchingHistory">{{ searchingHistory ? "…" : "搜索" }}</button></form>
      <div class="history-list">
        <div v-for="item in (historyQuery.trim() ? searchResults : chat.chats)" :key="item.id" class="history-row">
          <button class="history-item" :class="{ selected: item.id === chat.chatId }" type="button" @click="openChat(item.id)">{{ item.title || "新对话" }}</button>
          <div v-if="!item.sharedWithMe" class="history-actions"><button type="button" aria-label="重命名" @click.stop="renameChat(item)">✎</button><button type="button" aria-label="删除" @click.stop="deleteChat(item)">×</button></div>
        </div>
        <p v-if="!(historyQuery.trim() ? searchResults : chat.chats).length && !chat.loadingHistory" class="sidebar-empty">{{ historyQuery.trim() ? "没有匹配的对话" : "暂无历史对话" }}</p>
      </div>
      <nav class="nav-list" aria-label="工作区导航">
        <RouterLink class="nav-item" to="/projects">项目</RouterLink>
        <RouterLink class="nav-item" to="/documents">文档库</RouterLink>
        <RouterLink class="nav-item" to="/skills">Skills</RouterLink>
        <RouterLink class="nav-item" to="/scheduled-tasks">定时任务</RouterLink>
        <RouterLink class="nav-item" to="/settings/profile">个人设置</RouterLink>
        <RouterLink class="nav-item" to="/admin">管理后台</RouterLink>
      </nav>
      <div class="sidebar-footer">
        <span class="avatar">{{ (session.user?.name || session.user?.email || "U").slice(0, 1).toUpperCase() }}</span>
        <span class="user-label">{{ session.user?.name || session.user?.email }}</span>
        <button class="icon-button" type="button" aria-label="退出登录" @click="signOut">退出</button>
      </div>
    </aside>
    <main class="workspace">
      <header class="topbar">
        <span>{{ chat.chatId ? (chat.chats.find((item) => item.id === chat.chatId)?.title || "对话") : "新对话" }}</span>
        <div class="topbar-actions">
          <button v-if="chat.shareInfo?.isOwner" class="attach-button" type="button" @click="shareChat">分享</button>
          <button v-if="chat.chatId && chat.shareInfo && !chat.shareInfo.isOwner" class="attach-button" type="button" @click="forkChat">Fork 对话</button>
        </div>
        <label class="model-picker"><span>模型</span><select v-model="chat.selectedModelId" :disabled="chat.isBusy">
          <option v-for="model in chat.models" :key="model.id" :value="model.id">{{ model.name || model.id }}</option>
        </select></label>
      </header>
      <section class="chat-stage">
        <div v-if="chat.loadingMessages" class="empty-state">正在加载对话…</div>
        <div v-else-if="!chat.messages.length" class="empty-state">
          <p class="eyebrow">PI AGENT WORKSPACE</p><h1>今天想让 PiWork 帮你完成什么？</h1>
          <p>描述目标，Agent 可以在授权范围内调用工具、操作项目和执行任务。</p>
        </div>
        <div v-else class="messages">
          <article v-for="(message, index) in chat.messages" :key="message.id || message.role + index" class="message" :class="message.role">
            <div class="message-role">{{ message.role === "user" ? "你" : "PiWork" }}</div>
            <div v-if="message.parts.some((part) => part.type === 'text')" class="message-content" v-html="renderMarkdown(message)"></div>
            <div v-for="(file, fileIndex) in fileParts(message)" :key="fileIndex" class="attachment-chip"><a :href="file.url" target="_blank" rel="noopener noreferrer">{{ file.filename || "附件" }}</a></div>
            <details v-for="(part, reasoningIndex) in reasoningParts(message)" :key="'reasoning-' + reasoningIndex" class="runtime-part">
              <summary>思考过程</summary><pre>{{ part.text }}</pre>
            </details>
            <div v-for="source in sourceParts(message)" :key="source.url" class="source-card">
              <a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.title }}</a><p v-if="source.snippet">{{ source.snippet }}</p>
            </div>
            <div v-for="file in deliveredFiles(message)" :key="file.url" class="attachment-chip"><a :href="file.url" target="_blank" rel="noopener noreferrer">{{ file.name }}</a></div>
            <details v-for="(part, partIndex) in extraParts(message)" :key="partIndex" class="runtime-part">
              <summary>{{ extraLabel(part as Record<string, unknown>) }}</summary>
              <pre>{{ JSON.stringify(part, null, 2) }}</pre>
            </details>
            <div v-if="!chat.isBusy && message.id && (message.role === 'assistant' || (message.role === 'user' && chat.shareInfo?.isOwner))" class="message-actions">
              <button v-if="message.role === 'user' && chat.shareInfo?.isOwner" type="button" @click="editMessage(message)">编辑</button>
              <button v-if="message.role === 'assistant' && chat.shareInfo?.isOwner && messageIndex === chat.messages.length - 1" type="button" @click="regenerateLast">重新生成</button>
              <button v-if="message.role === 'assistant'" type="button" @click="copyMessage(message)">复制</button>
              <button v-if="message.role === 'assistant' && !chat.isReadonly" type="button" :aria-pressed="chat.votes.find((vote) => vote.messageId === message.id)?.isUpvoted === true" @click="voteMessage(message.id, 'up')">👍</button>
              <button v-if="message.role === 'assistant' && !chat.isReadonly" type="button" :aria-pressed="chat.votes.find((vote) => vote.messageId === message.id)?.isUpvoted === false && chat.votes.some((vote) => vote.messageId === message.id)" @click="voteMessage(message.id, 'down')">👎</button>
            </div>
            <div v-for="approval in approvalParts(message)" :key="approval.toolCallId" class="approval-card">
              <strong>工具需要授权：{{ approval.toolName || approval.type }}</strong>
              <p>Agent 请求执行此工具。确认前不会继续执行。</p>
              <div><button class="send-button" :disabled="chat.isBusy" @click="chat.respondToolApproval(approval.toolCallId, true)">允许执行</button><button class="icon-button danger" :disabled="chat.isBusy" @click="chat.respondToolApproval(approval.toolCallId, false)">拒绝</button></div>
            </div>
          </article>
          <div v-if="chat.isBusy" class="stream-indicator">PiWork 正在处理…</div>
        </div>
        <div class="composer-wrap">\n          <p v-if="actionNotice" class="notice-text" role="status">{{ actionNotice }}</p>
          <p v-if="chat.error" class="error" role="alert">{{ chat.error }}</p>
          <form class="composer" @submit.prevent="send">
            <textarea v-model="draft" rows="3" placeholder="给 PiWork 发送消息…" :disabled="chat.isReadonly || chat.isBusy" @keydown.enter.exact.prevent="send" />
            <div v-if="selectedFiles.length" class="selected-files"><span v-for="(file, index) in selectedFiles" :key="file.name + index">{{ file.name }} <button type="button" @click="selectedFiles.splice(index, 1)">×</button></span></div>
            <div class="composer-footer">
              <span class="muted">{{ chat.isReadonly ? "此对话为只读" : "Enter 发送 · Shift + Enter 换行" }}</span>
              <input ref="fileInput" class="file-input" type="file" multiple accept=".csv,.docx,.drawio,.epub,.gif,.htm,.html,.jpeg,.jpg,.json,.md,.odp,.ods,.odt,.pdf,.png,.pptx,.rtf,.svg,.txt,.webp,.xlsx,.xml,.yaml,.yml" @change="onFilesSelected" />
              <button class="attach-button" type="button" :disabled="chat.isBusy || selectedFiles.length >= 5" @click="fileInput?.click()">附件</button>
              <button v-if="chat.isBusy" class="send-button stop" type="button" @click="chat.stop">停止</button>
              <button v-else class="send-button" type="submit" :disabled="!draft.trim() && !selectedFiles.length">发送</button>
            </div>
          </form>
        </div>
      </section>
    </main>
  </div>
</template>
