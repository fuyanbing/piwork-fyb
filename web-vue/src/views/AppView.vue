<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { useSessionStore } from "../stores/session";
import { useChatStore } from "../stores/chat";
import type { ChatMessage } from "../types/chat";

const router = useRouter();
const route = useRoute();
const session = useSessionStore();
const chat = useChatStore();
const draft = ref("");
const chatIdFromRoute = computed(() => typeof route.params.id === "string" ? route.params.id : "");

function renderMarkdown(message: ChatMessage) {
  const raw = message.parts
    .filter((part) => part.type === "text")
    .map((part) => (part as { text: string }).text)
    .join("");
  return DOMPurify.sanitize(marked.parse(raw, { async: false }) as string);
}
function extraParts(message: ChatMessage) {
  return message.parts.filter((part) => part.type !== "text" && part.type !== "data-runtime-cursor" && part.type !== "data-reasoning-timing");
}
function extraLabel(part: Record<string, unknown>) {
  const data = (part.data && typeof part.data === "object" ? part.data : part) as Record<string, unknown>;
  return String(data.message || data.title || data.toolName || part.type || "Agent event");
}
async function send() {
  const text = draft.value;
  if (!text.trim() || chat.isBusy) return;
  draft.value = "";
  if (!chat.chatId) {
    chat.newChat();
    await router.replace({ name: "chat", params: { id: chat.chatId } });
  }
  await chat.send(text);
}
async function newChat() {
  chat.newChat();
  await router.push({ name: "chat", params: { id: chat.chatId } });
}
async function openChat(id: string) {
  await router.push({ name: "chat", params: { id } });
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
      <div class="history-list">
        <button v-for="item in chat.chats" :key="item.id" class="history-item" :class="{ selected: item.id === chat.chatId }" type="button" @click="openChat(item.id)">{{ item.title || "新对话" }}</button>
        <p v-if="!chat.chats.length && !chat.loadingHistory" class="sidebar-empty">暂无历史对话</p>
      </div>
      <nav class="nav-list" aria-label="工作区导航">
        <RouterLink class="nav-item" to="/projects">项目</RouterLink>
        <RouterLink class="nav-item" to="/documents">文档库</RouterLink>
        <RouterLink class="nav-item" to="/skills">Skills</RouterLink>
        <RouterLink class="nav-item" to="/scheduled-tasks">定时任务</RouterLink>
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
            <details v-for="(part, partIndex) in extraParts(message)" :key="partIndex" class="runtime-part">
              <summary>{{ extraLabel(part as Record<string, unknown>) }}</summary>
              <pre>{{ JSON.stringify(part, null, 2) }}</pre>
            </details>
          </article>
          <div v-if="chat.isBusy" class="stream-indicator">PiWork 正在处理…</div>
        </div>
        <div class="composer-wrap">
          <p v-if="chat.error" class="error" role="alert">{{ chat.error }}</p>
          <form class="composer" @submit.prevent="send">
            <textarea v-model="draft" rows="3" placeholder="给 PiWork 发送消息…" :disabled="chat.isReadonly || chat.isBusy" @keydown.enter.exact.prevent="send" />
            <div class="composer-footer">
              <span class="muted">{{ chat.isReadonly ? "此对话为只读" : "Enter 发送 · Shift + Enter 换行" }}</span>
              <button v-if="chat.isBusy" class="send-button stop" type="button" @click="chat.stop">停止</button>
              <button v-else class="send-button" type="submit" :disabled="!draft.trim()">发送</button>
            </div>
          </form>
        </div>
      </section>
    </main>
  </div>
</template>
