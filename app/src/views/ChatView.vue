<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElPopover, ElMessage } from "element-plus";
import {
  Plus,
  Folder,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Square,
  Share,
  Check,
  FileText,
  Upload,
  X,
  Globe,
  GitFork,
  Search,
  Blocks,
} from "lucide-vue-next";
import { useCommands } from "../composables/commands";
import { useUploadLimit } from "../composables/uploadLimit";
import ArtifactPanel from "../components/ArtifactPanel.vue";
import Message from "../components/Message.vue";
import ShareDialog, { type ShareInvite } from "../components/ShareDialog.vue";
import LibraryPicker from "../components/LibraryPicker.vue";
import { useChatStore } from "../stores/chat";
import { useSessionStore } from "../stores/session";
import { useProjects } from "../stores/projects";
import { useCollaboration } from "../composables/collaboration";
import { apiFetch } from "../api/client";
import { request, report } from "../composables/actions";
import type { ChatFile, ChatMessage, ChatSource } from "../types/chat";
import type { LibraryFile, Upload as Uploaded } from "../types/library";
import { t } from "../i18n";
const chat = useChatStore(),
  projects = useProjects(),
  session = useSessionStore();
const invite = ref<ShareInvite>();
const router = useRouter(),
  route = useRoute();
const { online, indicator, changed } = useCollaboration();
const draft = ref(""),
  editing = ref(""),
  project = ref(""),
  query = ref(""),
  modelQuery = ref("");
const fileInput = ref<HTMLInputElement>(),
  textarea = ref<HTMLTextAreaElement>(),
  scroll = ref<HTMLElement>();
const sharing = ref(false),
  picker = ref(false),
  plus = ref(false),
  models = ref(false),
  folders = ref(false),
  uploading = ref(false),
  bottom = ref(true),
  web = ref(false);
const sources = ref<ChatSource[]>([]),
  files = ref<ChatFile[]>([]);
const { options, skills, selectedSkill, commandIndex, list, choose, navigate } =
  useCommands(draft, textarea, models);
const { withinLimit } = useUploadLimit();
const activeProject = computed(() =>
  projects.list.find((p) => p.id === (route.params.projectId || project.value)),
);
const empty = computed(() => !chat.messages.length && !chat.loadingMessages);
const title = computed(
  () => chat.chats.find((c) => c.id === chat.chatId)?.title,
);
watch(
  () => chat.selectedModelId,
  (id) => {
    if (id) localStorage.setItem("chat-model", id);
  },
);
const disabled = computed(
  () => chat.isReadonly || chat.loadingMessages || uploading.value,
);
const choices = computed(() =>
  chat.models.filter((m) =>
    [m.name, m.id, m.provider]
      .join(" ")
      .toLowerCase()
      .includes(modelQuery.value.toLowerCase()),
  ),
);
const canAttach = computed(
  () => !disabled.value && !chat.isBusy && files.value.length < 5,
);
const visibleSources = computed(() =>
  sources.value.filter((s) =>
    (s.title + s.url).toLowerCase().includes(query.value.toLowerCase()),
  ),
);
async function selectProject(id: string) {
  folders.value = false;
  if (route.params.id) {
    if (activeProject.value?.id === id) return;
    const text = draft.value,
      attachments = files.value;
    await router.push("/");
    draft.value = text;
    files.value = attachments;
  }
  project.value = id;
}
function reset() {
  files.value = [];
  editing.value = "";
  project.value = "";
  sharing.value = false;
  invite.value = undefined;
  picker.value = false;
  sources.value = [];
  query.value = "";
  bottom.value = true;
  draft.value =
    sessionStorage.getItem("draft:" + session.user?.id + ":" + chat.chatId) ||
    "";
}
watch(() => chat.chatId, reset, { flush: "sync" });
watch(
  () => chat.artifact,
  (doc) => {
    if (doc) sources.value = [];
  },
);
watch(sharing, async (open, previous) => {
  const id = chat.chatId;
  if (open || !previous || !chat.isOwner) return;
  const data = await apiFetch<{
    participants?: import("../types/chat").Participant[];
  }>("/api/messages?chatId=" + encodeURIComponent(id));
  if (chat.chatId === id) chat.participants = data.participants || [];
});
watch(
  () => route.params.id,
  (id) => {
    if (typeof id === "string") {
      if (id !== chat.chatId || !chat.messages.length) void chat.openChat(id);
    } else {
      chat.newChat();
      if (typeof route.query.prompt === "string")
        draft.value = route.query.prompt;
    }
  },
  { immediate: true },
);
watch(draft, (text) => {
  const key = "draft:" + session.user?.id + ":" + chat.chatId;
  if (text) sessionStorage.setItem(key, text);
  else sessionStorage.removeItem(key);
  nextTick(() => {
    const el = textarea.value;
    if (el) {
      el.style.height = "auto";
      el.style.height = el.scrollHeight + "px";
    }
  });
});
function down() {
  if (scroll.value) scroll.value.scrollTop = scroll.value.scrollHeight;
}
function scrolled() {
  const el = scroll.value;
  if (el) bottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
}
watch(
  () => [
    chat.messages.length,
    chat.messages.at(-1)?.parts.at(-1)?.text,
    chat.notice,
  ],
  () => {
    if (bottom.value) nextTick(down);
  },
);
onMounted(() => {
  chat.loadModels().catch(report);
  apiFetch<{ available: boolean }>("/api/search/capability")
    .then((v) => (web.value = v.available))
    .catch(() => {});
  apiFetch<{ skills: typeof skills.value }>("/api/skills")
    .then((v) => (skills.value = v.skills))
    .catch(() => {});
  textarea.value?.focus();
});
onUnmounted(() => {
  chat.abortController?.abort();
});
const fileThreshold = 2000;
const maxCharacters = 50_000;
function textFile(value: string) {
  const now = new Date();
  const stamp = now
    .toISOString()
    .slice(0, 19)
    .replaceAll(/[-:]/g, "")
    .replace("T", "-");
  return new File(
    [value.replace(/\r\n?/g, "\n")],
    "pasted-text-" + stamp + ".txt",
    { type: "text/plain" },
  );
}
async function uploadChatFile(file: File, id: string) {
  const form = new FormData();
  form.append("file", file);
  form.append("chatId", id);
  return request<Uploaded>("/api/files/upload", "POST", form);
}
async function add(input: (File | LibraryFile)[]) {
  if (
    !canAttach.value ||
    !withinLimit(input.filter((item): item is File => item instanceof File))
  )
    return;
  const id = chat.chatId;
  uploading.value = true;
  picker.value = false;
  try {
    if (input.length + files.value.length > 5) {
      ElMessage.warning(t("common.attachmentLimit", { count: 5, limit: 5 }));
      return;
    }
    for (const file of input) {
      let value: Uploaded;
      if (file instanceof File) {
        value = await uploadChatFile(file, id);
      } else
        value = await request<Uploaded>(
          "/api/library/" + file.id + "/attachment",
          "POST",
        );
      if (id !== chat.chatId) return;
      files.value.push({
        filename: value.name,
        mediaType: value.contentType,
        url: value.url,
      });
    }
  } finally {
    uploading.value = false;
    if (fileInput.value) fileInput.value.value = "";
  }
}
onMounted(() => {
  if (!route.params.id && route.query.prompt && chat.taskAttachments.length) {
    const attachments = chat.taskAttachments.splice(0);
    return add(attachments).catch(report);
  }
});
function paste(event: ClipboardEvent) {
  if (event.clipboardData?.files.length) {
    event.preventDefault();
    void add(Array.from(event.clipboardData.files)).catch(report);
    return;
  }
  const value = event.clipboardData?.getData("text/plain");
  if (
    value &&
    value.length > fileThreshold &&
    canAttach.value &&
    !selectedSkill.value
  ) {
    event.preventDefault();
    const id = chat.chatId;
    void add([textFile(value)])
      .then(() => {
        if (chat.chatId === id)
          ElMessage.success(t("chat.longTextAttachedAsTxt"));
      })
      .catch((err) => {
        if (chat.chatId === id) draft.value += value;
        report(err);
      });
  }
}
function edit(m: ChatMessage) {
  selectedSkill.value = undefined;
  draft.value = m.parts
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("\n");
  files.value = m.parts.flatMap((p) =>
    p.type === "file" && p.url && p.mediaType
      ? [
          {
            filename: p.filename || t("chat.attachment"),
            url: p.url,
            mediaType: p.mediaType,
          },
        ]
      : [],
  );
  editing.value = m.id;
  textarea.value?.focus();
}
async function send() {
  if (
    disabled.value ||
    chat.isBusy ||
    (!draft.value.trim() && !files.value.length && !selectedSkill.value)
  )
    return;
  if (!chat.selectedModelId) {
    chat.error = t("chat.noModelsConfiguredHint");
    return;
  }
  const id = chat.chatId;
  const content = selectedSkill.value
      ? ("/" + selectedSkill.value.name + " " + draft.value.trim()).trim()
      : draft.value,
    attachments = [...files.value];
  if (content.length > maxCharacters) {
    ElMessage.warning(
      t("chat.messageTooLong", {
        limit: maxCharacters.toLocaleString("en-US"),
      }),
    );
    return;
  }
  uploading.value = true;
  let text = content;
  try {
    if (
      !selectedSkill.value &&
      !project.value &&
      content.trim().length > fileThreshold &&
      attachments.length < 5
    ) {
      // Preserve the original message if the optional file conversion fails.
      const uploaded = await uploadChatFile(textFile(content), id).catch(
        () => null,
      );
      if (id !== chat.chatId) return;
      if (uploaded) {
        attachments.push({
          filename: uploaded.name,
          mediaType: uploaded.contentType,
          url: uploaded.url,
        });
        text = "";
        ElMessage.success(t("chat.longTextAttachedAsTxt"));
      }
    }
    if (editing.value) await chat.truncate(editing.value);
    if (project.value && !route.params.id)
      await request("/api/projects/" + project.value + "/chats", "POST", {
        id,
        title: content.slice(0, 100),
      });
    if (chat.chatId !== id) return;
    draft.value = "";
    selectedSkill.value = undefined;
    editing.value = "";
    files.value = [];
    bottom.value = true;
    const running = chat.send(text, attachments);
    if (!route.params.id)
      await router.replace(
        (project.value ? "/projects/" + project.value : "") + "/chat/" + id,
      );
    uploading.value = false;
    await running;
    if (chat.error && id === chat.chatId && !draft.value) {
      draft.value = text;
      files.value = attachments;
    }
  } finally {
    uploading.value = false;
    nextTick(() => textarea.value?.focus());
  }
}
async function retry() {
  const m = [...chat.messages].reverse().find((m) => m.role === "user");
  if (!m || !chat.selectedModelId || draft.value || files.value.length) return;
  edit(m);
  await send();
}
function keydown(e: KeyboardEvent) {
  if (navigate(e)) return;
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    void send().catch(report);
  }
}
async function fork() {
  const result = await request<{ chatId: string }>("/api/chat/fork", "POST", {
    chatId: chat.chatId,
  });
  await chat.loadHistory();
  await router.push("/chat/" + result.chatId);
}
</script>
<template>
  <div
    class="flex h-full min-w-0"
    @dragover.prevent
    @drop.prevent="add(Array.from($event.dataTransfer?.files || []))"
  >
    <div class="relative flex min-w-0 flex-1 flex-col">
      <header
        v-if="!empty || route.params.projectId"
        class="flex min-h-14 items-center gap-3 px-5"
      >
        <RouterLink
          v-if="route.params.projectId"
          :to="'/projects/' + route.params.projectId"
          class="flex items-center gap-2"
          ><Folder :size="16" />{{ activeProject?.name }} /</RouterLink
        >
        <span class="max-w-[55%] truncate text-[15px] text-muted-foreground">{{
          title || t("chat.newChat")
        }}</span>
        <div
          class="ml-auto flex -space-x-1"
          v-if="chat.participants.length > 1"
        >
          <span
            class="grid size-7 place-items-center rounded-full border bg-muted text-xs"
            v-for="m in chat.participants"
            :title="m.name || ''"
            :key="m.userId"
            :class="online.includes(m.userId) && 'ring-1 ring-green-500'"
            >{{ m.name?.slice(0, 1) || "·" }}</span
          >
        </div>
        <button
          v-if="chat.isOwner && !activeProject"
          class="btn ml-auto border-0"
          @click="sharing = true"
        >
          <Share />{{ t("chat.share") }}
        </button>
        <button
          v-else-if="!chat.isOwner && chat.messages.length && !chat.isBusy"
          class="btn ml-auto"
          @click="fork"
        >
          <GitFork />{{ t("chat.join.fork") }}
        </button>
      </header>
      <div ref="scroll" class="min-h-0 flex-1 overflow-auto" @scroll="scrolled">
        <div class="mx-auto max-w-[832px] px-4 pb-5 md:px-8">
          <p class="muted p-6 text-center" v-if="chat.loadingMessages">
            {{ t("common.loading") }}
          </p>
          <Message
            v-for="(m, i) in chat.messages"
            :key="m.id || i"
            :message="m"
            :last="i === chat.messages.length - 1"
            @edit="edit"
            @retry="retry"
            @sources="
              query = '';
              chat.artifact = undefined;
              sources = $event;
            "
          />
          <p class="muted animate-pulse" v-if="chat.isBusy">
            {{ chat.notice || t("chat.waiting") }}
          </p>
          <p v-if="indicator" class="muted">{{ indicator }}</p>
        </div>
      </div>
      <div
        class="mx-auto flex w-full max-w-[832px] flex-col items-center gap-2 px-4 pb-6 md:px-8"
        :class="
          empty &&
          'absolute left-1/2 top-[calc(35%+6px)] -translate-x-1/2 max-md:top-[30%] max-h-[75%]'
        "
      >
        <button
          v-if="!bottom"
          class="icon rounded-full border bg-card shadow"
          @click="down"
          :title="t('common.scrollToBottom')"
        >
          <ArrowDown />
        </button>
        <div class="error" role="alert" v-if="chat.error">
          {{ chat.error
          }}<button class="icon" @click="chat.error = ''"><X /></button>
        </div>
        <form
          v-if="!chat.isReadonly"
          @submit.prevent="send"
          class="openai-composer relative w-full"
          :class="
            empty ? 'openai-composer--empty' : 'openai-composer--conversation'
          "
        >
          <div
            v-if="options.length"
            ref="list"
            role="listbox"
            class="panel absolute bottom-full z-20 mb-1 max-h-[min(260px,28dvh)] w-full overflow-y-auto! p-2 shadow-lg"
          >
            <button
              type="button"
              role="option"
              :aria-selected="commandIndex === i"
              v-for="(item, i) in options"
              :key="item.name"
              class="item"
              :class="{ active: commandIndex === i }"
              @mouseenter="commandIndex = i"
              @mousedown.prevent
              @click="choose(item)"
            >
              <Blocks /> <span class="shrink-0">/{{ item.name }}</span>
              <span v-if="item.displayName" class="font-medium">{{
                item.displayName
              }}</span>
              <span class="muted truncate">{{ item.description }}</span>
            </button>
          </div>
          <div
            data-slot="input-group"
            class="relative z-10 flex w-full flex-col justify-between border"
          >
            <div
              v-if="editing"
              class="flex items-center justify-between px-5 pt-3 text-link"
            >
              {{ t("chat.editingMessage")
              }}<button
                type="button"
                class="icon"
                @click="
                  draft = '';
                  editing = '';
                  files = [];
                "
              >
                <X />
              </button>
            </div>
            <div class="toolbar px-5 pt-4" v-if="files.length || uploading">
              <span
                v-for="(f, i) in files"
                :key="i"
                class="flex items-center gap-2 rounded-xl border p-1.5"
                ><img
                  v-if="f.mediaType.startsWith('image/')"
                  class="size-9 rounded-md object-cover"
                  :src="f.url"
                  alt="" /><FileText v-else :size="18" /><span
                  class="max-w-32 truncate"
                  >{{ f.filename }}</span
                ><button
                  type="button"
                  class="icon"
                  @click="files.splice(i, 1)"
                  :title="t('chat.removeAttachment')"
                >
                  <X /></button></span
              ><span v-if="uploading">{{ t("common.loading") }}</span>
            </div>
            <button
              v-if="selectedSkill"
              type="button"
              class="badge ml-5 mt-3 flex items-center gap-2 self-start"
              @click="
                selectedSkill = undefined;
                textarea?.focus();
              "
            >
              <Blocks :size="14" />{{
                selectedSkill.displayName || selectedSkill.name
              }}<X :size="14" />
            </button>
            <textarea
              ref="textarea"
              v-model="draft"
              rows="1"
              :disabled="disabled"
              class="mx-5 mt-4 max-h-[min(320px,34dvh)] min-h-[48px] resize-none text-[16px] leading-6 outline-none placeholder:text-[var(--chat-placeholder)]"
              :placeholder="t('chat.askAnything')"
              @input="changed"
              @keydown="keydown"
              @paste="paste"
            />
            <div class="flex items-center gap-1.5 px-3 pb-5 pt-1">
              <input
                hidden
                type="file"
                ref="fileInput"
                multiple
                @change="add(Array.from(fileInput?.files || []))"
              />
              <ElPopover
                v-model:visible="plus"
                trigger="click"
                placement="top-start"
                :width="280"
                :show-arrow="false"
              >
                <template #reference
                  ><button
                    class="icon rounded-full text-foreground"
                    type="button"
                    :title="t('chat.inputTools')"
                  >
                    <Plus /></button
                ></template>
                <button
                  class="item"
                  :disabled="!canAttach"
                  @click="
                    plus = false;
                    fileInput?.click();
                  "
                >
                  <Upload />{{ t("chat.uploadFromComputer") }}
                </button>
                <button
                  class="item"
                  :disabled="!canAttach"
                  @click="
                    plus = false;
                    picker = true;
                  "
                >
                  <FileText />{{ t("chat.pickDocuments") }}
                </button>
                <button
                  class="item"
                  :disabled="!web"
                  :title="
                    t(
                      web
                        ? 'chat.webSearch.actionHint'
                        : 'chat.webSearch.unavailable',
                    )
                  "
                  @click="
                    plus = false;
                    draft = t('chat.webSearch.promptPrefix') + draft;
                    textarea?.focus();
                  "
                >
                  <Globe />{{ t("chat.webSearch.action") }}
                </button>
              </ElPopover>
              <div class="flex-1" />
              <ElPopover
                v-model:visible="models"
                placement="top-end"
                trigger="click"
                :width="300"
                :show-arrow="false"
              >
                <template #reference
                  ><button
                    type="button"
                    :disabled="
                      chat.isBusy ||
                      (!chat.allowSwitch && chat.models.length > 0)
                    "
                    class="flex h-[30px] max-w-[180px] items-center gap-1 rounded-full bg-muted px-3 text-[13px]"
                    :title="t('chatCommands.model')"
                  >
                    <span class="truncate">{{
                      chat.selectedModel?.name ||
                      chat.selectedModel?.id ||
                      t(
                        chat.loadedModels
                          ? "chat.noModelConfigured"
                          : "chat.autoModel",
                      )
                    }}</span><ChevronDown :size="14" /></button
                ></template>
                <div v-if="!chat.models.length" class="p-4">
                  <p>{{ t("chat.noModelsConfiguredHint") }}</p>
                  <RouterLink
                    class="mt-3 block text-link"
                    v-if="session.profile?.role === 'admin'"
                    to="/admin/models"
                    >{{ t("admin.modelManagement") }}</RouterLink
                  >
                </div>
                <div v-else class="max-h-80 overflow-auto">
                  <label class="item"
                    ><Search /><input
                      v-model="modelQuery"
                      :placeholder="t('appSidebar.search')"
                  /></label>
                  <button
                    v-for="m in choices"
                    :key="m.id"
                    class="item"
                    @click="
                      chat.selectedModelId = m.id;
                      models = false;
                    "
                  >
                    <span class="flex-1 truncate">{{
                      m.name || m.id
                    }}</span><Check v-if="m.id === chat.selectedModelId" />
                  </button></div
              ></ElPopover>
              <button
                v-if="chat.isBusy"
                type="button"
                class="icon rounded-full bg-foreground text-background"
                :title="t('chat.stopGenerating')"
                @click="chat.stop"
              >
                <Square fill="currentColor" />
              </button>
              <button
                v-else
                class="grid size-[30px] place-items-center rounded-full bg-primary text-white disabled:opacity-20!"
                type="submit"
                :disabled="
                  disabled || (!draft.trim() && !files.length && !selectedSkill)
                "
                :title="t('chat.askAnythingAction')"
              >
                <ArrowUp :size="20" />
              </button>
            </div>
          </div>
          <div
            v-if="empty"
            class="relative z-0 mx-5 -mt-4 flex h-12 items-end rounded-b-2xl bg-[#f7f7f7] px-1.5 pb-1.5 dark:bg-muted"
          >
            <ElPopover
              v-model:visible="folders"
              trigger="click"
              placement="top-start"
              :width="288"
              :show-arrow="false"
            >
              <template #reference
                ><button
                  type="button"
                  class="flex h-[30px] min-w-0 items-center gap-2 rounded-lg px-2 text-muted-foreground hover:bg-card"
                >
                  <Folder :size="17" /><span class="truncate">{{
                    activeProject?.name || t("chat.project")
                  }}</span>
                </button></template
              >
              <div class="max-h-64 overflow-auto">
                <button
                  v-if="activeProject"
                  class="item"
                  @click="selectProject('')"
                >
                  {{ t("chat.clearProjectSelection") }}
                </button>
                <button
                  v-for="p in projects.list"
                  :key="p.id"
                  class="item"
                  @click="selectProject(p.id)"
                >
                  <Folder />{{ p.name }}
                </button>
                <button
                  class="item"
                  @click="
                    async () => {
                      folders = false;
                      const next = await projects.create();
                      if (next) selectProject(next);
                    }
                  "
                >
                  <Plus />{{ t("chat.newProject") }}
                </button>
              </div></ElPopover
            >
          </div>
        </form>
      </div>
    </div>
    <ArtifactPanel
      v-if="chat.artifact"
      :doc="chat.artifact"
      :readonly="chat.isReadonly"
      :busy="
        disabled || chat.isBusy || !!draft || !!files.length || !!selectedSkill
      "
      @ask="
        draft = $event;
        send();
      "
      @close="chat.artifact = undefined"
    />
    <aside
      v-else-if="sources.length"
      class="flex w-[420px] max-w-full shrink-0 flex-col border-l bg-card max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-30"
    >
      <header class="panel-title h-14">
        {{ t("chat.webSourcesTitle", { count: sources.length })
        }}<button class="icon" @click="sources = []"><X /></button>
      </header>
      <div class="overflow-auto p-5">
        <input
          v-if="sources.length > 6"
          class="field mb-4"
          v-model="query"
          :placeholder="t('chat.filterSources')"
        />
        <p class="muted py-5" v-if="!visibleSources.length">
          {{ t("chat.noMatchingSources") }}
        </p>
        <a
          v-for="s in visibleSources"
          :key="s.url"
          :href="s.url"
          class="mb-6 block hover:text-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span
            class="mb-1 flex items-center gap-2 text-xs text-muted-foreground"
            ><img
              loading="lazy"
              class="size-4 rounded-sm"
              alt=""
              :src="
                '/api/favicon?host=' + encodeURIComponent(s.url.split('/')[2])
              "
              @error="($event.target as HTMLImageElement).hidden = true"
            />{{ s.url.split("/")[2]
            }}<time v-if="s.publishedAt">{{
              s.publishedAt.slice(0, 10)
            }}</time></span
          ><strong class="line-clamp-2">{{ s.title }}</strong>
          <p class="mt-1 line-clamp-3 text-xs text-muted-foreground">
            {{ s.snippet }}
          </p></a
        >
      </div>
    </aside>
    <ShareDialog
      v-model:invite="invite"
      v-if="sharing"
      :id="chat.chatId"
      @close="sharing = false"
    />
    <LibraryPicker
      v-if="picker"
      :limit="5 - files.length"
      @close="picker = false"
      @selected="add"
    />
  </div>
</template>
