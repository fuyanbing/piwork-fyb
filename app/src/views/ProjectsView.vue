<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  Folder,
  Plus,
  Pencil,
  Trash2,
  Send,
  Share,
  Paperclip,
  Files,
  MessageSquare,
} from "lucide-vue-next";
import { ElDialog } from "element-plus";
import { useProjects } from "../stores/projects";
import { useSessionStore } from "../stores/session";
import { useChatStore } from "../stores/chat";
import { apiFetch } from "../api/client";
import { request, confirmAction, report } from "../composables/actions";
import { t, date } from "../i18n";
import type { LibraryFile } from "../types/library";
import LibraryPicker from "../components/LibraryPicker.vue";
import ShareDialog from "../components/ShareDialog.vue";
import State from "../components/State.vue";
type Source = {
  name: string;
  id: string;
  type: string;
  textChars: number | null;
  storedTextTruncated: boolean;
};
type Row = {
  chatId: string;
  title: string;
  summary: string;
  createdAt: string;
};
const router = useRouter(),
  route = useRoute(),
  session = useSessionStore(),
  projects = useProjects(),
  chat = useChatStore();
const id = computed(() => String(route.params.projectId || "")),
  project = computed(() => projects.list.find((p) => p.id === id.value));
const owner = computed(() => project.value?.userId === session.user?.id);
const path = computed(() => "/api/projects/" + encodeURIComponent(id.value));
const sources = ref<Source[]>([]),
  chats = ref<Row[]>([]),
  preview = ref<Source>();
const error = ref(""),
  loading = ref(false),
  prompt = ref(""),
  tab = ref("chats"),
  share = ref(false),
  pick = ref(false),
  busy = ref(false);
const input = ref<HTMLInputElement>();
let version = 0;
async function load() {
  const current = ++version;
  if (!id.value) return;
  error.value = "";
  loading.value = true;
  try {
    const [c, s] = await Promise.all([
      apiFetch<{ chats: Row[] }>(path.value + "/chats"),
      apiFetch<{ sources: Source[] }>(path.value + "/sources"),
    ]);
    if (version === current) {
      chats.value = c.chats;
      sources.value = s.sources;
    }
  } catch (e) {
    if (version === current)
      error.value = e instanceof Error ? e.message : t("projects.readFailed");
  } finally {
    if (version === current) loading.value = false;
  }
}
watch(
  id,
  () => {
    tab.value = "chats";
    share.value = false;
    prompt.value = "";
    preview.value = undefined;
    void load();
  },
  { immediate: true },
);
async function create() {
  const next = await projects.create();
  if (next) router.push("/projects/" + next);
}
async function start() {
  const projectId = id.value;
  if (busy.value || !prompt.value.trim()) return;
  busy.value = true;
  try {
    await chat.loadModels();
    if (!chat.selectedModelId) {
      error.value = t("chat.noModelsConfiguredHint");
      return;
    }
    const { chat: row } = await request<{ chat: { id: string } }>(
      path.value + "/chats",
      "POST",
      { title: prompt.value.slice(0, 100) },
    );
    if (projectId !== id.value) return;
    chat.newChat(row.id);
    const run = chat.send(prompt.value, []);
    await router.push("/projects/" + projectId + "/chat/" + row.id);
    await run;
  } finally {
    busy.value = false;
  }
}
async function upload(files: (File | LibraryFile)[]) {
  busy.value = true;
  pick.value = false;
  const target = path.value;
  try {
    for (const f of files) {
      let file: File;
      if (f instanceof File) file = f;
      else {
        const response = await fetch("/api/library/" + f.id);
        if (!response.ok) throw new Error(t("projects.importFailed"));
        file = new File([await response.blob()], f.name, {
          type: f.contentType || "",
        });
      }
      const form = new FormData();
      form.append("file", file);
      await request(target + "/sources", "POST", form);
    }
  } finally {
    if (input.value) input.value.value = "";
    busy.value = false;
    await load();
  }
}
async function remove(row: Source | Row) {
  const source = "type" in row;
  if (
    !(await confirmAction(
      t(
        source
          ? "projects.deleteSourceConfirmTitle"
          : "projects.deleteChatConfirmTitle",
      ),
      source
        ? t("projects.deleteSourceConfirmDescription", { name: row.name })
        : t("chat.deleteChatDescription", { title: row.title }),
    ))
  )
    return;
  if (source) await request(path.value + "/sources/" + row.id, "DELETE");
  else await chat.deleteChat(row.chatId);
  await load();
}
</script>
<template>
  <div class="page max-w-[780px] lg:pt-20!">
    <State
      :loading="projects.loading"
      :error="projects.error"
      @retry="projects.load"
    >
      <template v-if="!id">
        <header class="toolbar mb-8">
          <h1 class="heading text-3xl! flex-1">
            {{ t("projects.listTitle") }}
          </h1>
          <button class="btn rounded-full" @click="create">
            <Plus />{{ t("projects.createTitle") }}
          </button>
        </header>
        <RouterLink
          v-for="p in projects.list"
          :key="p.id"
          :to="'/projects/' + p.id"
          class="row py-4! hover:bg-muted"
          ><Folder :size="19" /><span class="flex-1 truncate font-medium"
            >{{ p.name
            }}<small class="block muted mt-1">{{
              t("projects.updatedAtLabel", {
                date: new Date(p.updatedAt).toLocaleDateString(),
              })
            }}</small></span
          ><span v-if="!p.isOwner" class="badge">{{
            t("projects.sharedBadge")
          }}</span></RouterLink
        >
        <div v-if="!projects.list.length" class="muted py-24 text-center">
          <Folder class="mx-auto mb-5" :size="34" />{{
            t("projects.emptyHint")
          }}
        </div>
      </template>
      <template v-else-if="project">
        <header class="toolbar mb-7">
          <Folder />
          <h1 class="heading text-3xl! min-w-0 flex-1 truncate">
            {{ project.name }}
          </h1>
          <template v-if="owner"
            ><button
              class="icon"
              :title="t('documents.rename')"
              @click="projects.rename(project)"
            >
              <Pencil /></button
            ><button
              class="icon"
              :title="t('common.delete')"
              @click="
                projects.remove(project).then((done) => {
                  if (done) router.replace('/projects');
                })
              "
            >
              <Trash2 />
            </button>
            <button class="btn" @click="share = true">
              <Share />{{ t("chat.share") }}
            </button></template
          >
        </header>
        <form
          class="openai-composer openai-composer--empty mb-9"
          @submit.prevent="start"
        >
          <div
            data-slot="input-group"
            class="flex items-center gap-2 border rounded-full! p-2 px-4"
          >
            <textarea
              rows="1"
              class="flex-1 resize-none text-base outline-none"
              v-model="prompt"
              :placeholder="
                t('projects.inputPlaceholder', { name: project.name })
              "
              @keydown.enter.exact="
                (e) => {
                  if (!e.isComposing) {
                    e.preventDefault();
                    start().catch(report);
                  }
                }
              "
            />
            <button
              class="icon rounded-full! bg-foreground! text-background!"
              :title="t('projects.startChatAction')"
              :disabled="busy || !prompt.trim()"
            >
              <Send />
            </button>
          </div>
        </form>
        <nav class="toolbar mb-5 border-b pb-3">
          <button
            class="btn border-none"
            :class="tab === 'chats' && 'bg-muted!'"
            @click="tab = 'chats'"
          >
            {{ t("projects.chatsTab") }}</button><button
            class="btn border-none"
            :class="tab === 'sources' && 'bg-muted!'"
            @click="tab = 'sources'"
          >
            {{ t("projects.sourcesTab") }}
          </button>
          <template v-if="owner && tab === 'sources'"
            ><input
              hidden
              ref="input"
              type="file"
              multiple
              @change="upload(Array.from(input?.files || []))"
            /><button
              class="btn ml-auto"
              :disabled="busy"
              @click="input?.click()"
            >
              <Paperclip />{{ t("projects.uploadAction") }}</button
            ><button class="btn" @click="pick = true" :disabled="busy">
              {{ t("chat.pickDocuments") }}
            </button></template
          >
        </nav>
        <State :loading="loading" :error="error" @retry="load">
          <template v-if="tab === 'chats'"
            ><div v-for="c in chats" :key="c.chatId" class="row hover:bg-muted">
              <MessageSquare :size="17" /><RouterLink
                class="min-w-0 flex-1"
                :to="'/projects/' + id + '/chat/' + c.chatId"
                ><p class="truncate font-medium">{{ c.title }}</p>
                <p class="muted truncate">{{ c.summary }}</p></RouterLink
              ><small>{{ date(c.createdAt) }}</small
              ><button class="icon" @click="remove(c)"><Trash2 /></button>
            </div>
            <p v-if="!chats.length" class="muted p-14 text-center">
              {{ t("projects.emptyChatsHint") }}
            </p></template
          >
          <template v-else
            ><div class="row" v-for="s in sources" :key="s.id">
              <Files :size="18" /><button
                :disabled="s.textChars !== null"
                class="min-w-0 flex-1 truncate text-left disabled:opacity-100!"
                @click="preview = s"
              >
                {{ s.name }}</button
              ><small>{{
                s.textChars === null
                  ? s.type
                  : t("projects.sourceStoredChars", { count: s.textChars })
              }}</small
              ><button v-if="owner" class="icon" @click="remove(s)">
                <Trash2 />
              </button>
            </div>
            <p v-if="!sources.length" class="muted p-14 text-center">
              {{ t("projects.emptySourcesTitle") }}
            </p></template
          >
        </State>
        <ElDialog
          :model-value="!!preview"
          @close="preview = undefined"
          :title="preview?.name"
          ><img
            v-if="preview"
            :src="path + '/sources/' + preview.id"
            :alt="preview.name"
        /></ElDialog>
        <ShareDialog v-if="share" :id="id" project @close="share = false" />
        <LibraryPicker
          v-if="pick"
          :limit="10"
          @close="pick = false"
          @selected="upload"
        />
      </template>
      <p v-else class="error">{{ error || t("projects.readFailed") }}</p>
    </State>
  </div>
</template>
