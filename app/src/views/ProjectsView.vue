<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  Folder,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  Ellipsis,
  Share,
  Paperclip,
  Files,
} from "lucide-vue-next";
import { ElDialog, ElPopover } from "element-plus";
import { useProjects } from "../stores/projects";
import { useSessionStore } from "../stores/session";
import { useChatStore } from "../stores/chat";
import { apiFetch } from "../api/client";
import { request, confirmAction, report } from "../composables/actions";
import { t, date } from "../i18n";
import type { LibraryFile } from "../types/library";
import LibraryPicker from "../components/LibraryPicker.vue";
import ShareDialog, { type ShareInvite } from "../components/ShareDialog.vue";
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
const invite = ref<ShareInvite>();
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
    invite.value = undefined;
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
  <div
    class="page max-w-3xl! px-6! pb-16! md:px-8!"
    :class="id ? 'pt-12!' : 'pt-14!'"
  >
    <State
      :loading="projects.loading"
      :error="projects.error"
      @retry="projects.load"
    >
      <template v-if="!id">
        <header class="toolbar mb-8">
          <h1 class="heading text-[32px]! leading-10! flex-1">
            {{ t("projects.listTitle") }}
          </h1>
          <button class="btn rounded-full gap-1.5" @click="create">
            <Plus />{{ t("projects.createTitle") }}
          </button>
        </header>
        <div
          v-for="p in projects.list"
          :key="p.id"
          class="group flex items-center gap-3 rounded-md border border-transparent px-3 py-3 hover:bg-muted/50"
        >
          <RouterLink
            :to="'/projects/' + p.id"
            class="flex min-w-0 flex-1 items-center gap-4"
          >
            <Folder :size="20" class="text-muted-foreground" />
            <span class="flex-1 truncate text-base font-medium"
              >{{ p.name }}
              <small class="block text-sm font-normal text-muted-foreground">{{
                t("projects.updatedAtLabel", {
                  date: new Date(p.updatedAt).toLocaleDateString(undefined, {
                    month: "numeric",
                    day: "numeric",
                  }),
                })
              }}</small></span
            >
            <span v-if="!p.isOwner" class="badge">{{
              t("projects.sharedBadge")
            }}</span>
          </RouterLink>
          <ElPopover
            v-if="p.isOwner || p.userId === session.user?.id"
            trigger="click"
            :show-arrow="false"
            placement="bottom-end"
          >
            <template #reference
              ><button
                class="icon md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                :aria-label="t('projects.moreActions')"
              >
                <Ellipsis /></button
            ></template>
            <button class="item" @click="projects.rename(p)">
              <Pencil />{{ t("projects.renameAction") }}
            </button>
            <button class="item danger" @click="projects.remove(p)">
              <Trash2 />{{ t("projects.deleteAction") }}
            </button>
          </ElPopover>
        </div>
        <div v-if="!projects.list.length" class="muted py-24 text-center">
          <Folder class="mx-auto mb-5" :size="34" />{{
            t("projects.emptyHint")
          }}
        </div>
      </template>
      <template v-else-if="project">
        <header class="toolbar mb-7">
          <Folder />
          <h1 class="heading text-[32px]! leading-10! min-w-0 flex-1 truncate">
            {{ project.name }}
          </h1>
          <template v-if="owner">
            <button class="btn rounded-full" @click="share = true">
              <Share />{{ t("chat.share") }}
            </button>
            <ElPopover
              trigger="click"
              :show-arrow="false"
              placement="bottom-end"
            >
              <template #reference
                ><button class="icon" :aria-label="t('projects.moreActions')">
                  <Ellipsis /></button
              ></template>
              <button class="item" @click="projects.rename(project)">
                <Pencil />{{ t("projects.renameAction") }}
              </button>
              <button
                class="item danger"
                @click="
                  projects.remove(project).then((done) => {
                    if (done) router.replace('/projects');
                  })
                "
              >
                <Trash2 />{{ t("projects.deleteProjectAction") }}
              </button>
            </ElPopover></template
          >
        </header>
        <form class="openai-composer mb-8" @submit.prevent="start">
          <div
            data-slot="input-group"
            class="flex items-center gap-1 border rounded-full! p-2 px-2.5"
          >
            <ElPopover
              v-if="owner"
              trigger="click"
              placement="bottom-start"
              :show-arrow="false"
              :width="210"
            >
              <template #reference
                ><button
                  type="button"
                  class="icon"
                  :aria-label="t('projects.uploadMenu')"
                >
                  <Plus /></button
              ></template>
              <button class="item" :disabled="busy" @click="input?.click()">
                <Paperclip />{{ t("projects.uploadFromComputer") }}
              </button>
              <button class="item" :disabled="busy" @click="pick = true">
                <Files />{{ t("projects.pickDocuments") }}
              </button>
            </ElPopover>
            <textarea
              rows="1"
              class="h-10 flex-1 resize-none py-2 text-base outline-none"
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
              <ArrowUp />
            </button>
          </div>
        </form>
        <input
          hidden
          ref="input"
          type="file"
          multiple
          @change="upload(Array.from(input?.files || []))"
        />
        <nav class="toolbar mb-5 gap-1">
          <button
            class="btn rounded-full border-none"
            :class="tab === 'chats' && 'bg-muted!'"
            @click="tab = 'chats'"
          >
            {{ t("projects.chatsTab") }}</button><button
            class="btn rounded-full border-none"
            :class="tab === 'sources' && 'bg-muted!'"
            @click="tab = 'sources'"
          >
            {{ t("projects.sourcesTab") }}
          </button>
          <template v-if="owner && tab === 'sources'"
            ><button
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
            ><div
              v-for="c in chats"
              :key="c.chatId"
              class="row group rounded-lg border-none! hover:bg-muted"
            >
              <RouterLink
                class="min-w-0 flex-1"
                :to="'/projects/' + id + '/chat/' + c.chatId"
                ><p class="truncate font-medium">{{ c.title }}</p>
                <p class="muted truncate">{{ c.summary || "—" }}</p></RouterLink
              ><small>{{ date(c.createdAt) }}</small
              ><ElPopover
                trigger="click"
                placement="bottom-end"
                :show-arrow="false"
                ><template #reference
                  ><button
                    class="icon md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                    :aria-label="t('projects.moreActions')"
                  >
                    <Ellipsis /></button></template
                ><button class="item danger" @click="remove(c)">
                  <Trash2 />{{ t("common.delete") }}
                </button></ElPopover
              >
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
        <ShareDialog
          v-model:invite="invite"
          v-if="share"
          :id="id"
          project
          @close="share = false"
        />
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
