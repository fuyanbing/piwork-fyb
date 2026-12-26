<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, computed } from "vue";
import { useRouter, useRoute } from "vue-router";
import { ElDialog, ElPopover } from "element-plus";
import {
  Search,
  MessageCircle,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  SquarePen,
  Clock3,
  FileText,
  Grid2x2,
  Folder,
  ChevronRight,
  Ellipsis,
  Pencil,
  Trash2,
  Menu,
  Users,
} from "lucide-vue-next";
import { useProjects } from "../stores/projects";
import { useChatStore } from "../stores/chat";
import { apiFetch } from "../api/client";
import type { ChatSummary } from "../types/chat";
import { inputName, report } from "../composables/actions";
import UserMenu from "./UserMenu.vue";
import { t } from "../i18n";
const router = useRouter(),
  route = useRoute(),
  chat = useChatStore(),
  projects = useProjects();
const collapsed = ref(localStorage.getItem("sidebar") === "collapsed"),
  mobile = ref(false),
  search = ref(false);
const small = computed(() => collapsed.value && !mobile.value);
const projectName = ref(""),
  savingProject = ref(false);
async function saveProject() {
  if (!projectName.value.trim() || savingProject.value) return;
  savingProject.value = true;
  try {
    await projects.saveProject(projectName.value.trim());
  } finally {
    savingProject.value = false;
  }
}
const retry = ref(0),
  highlight = ref(0),
  searchInput = ref<HTMLInputElement>(),
  results = ref<HTMLElement>();
function move(step: number) {
  if (!matches.value.length) return;
  highlight.value =
    (highlight.value + step + matches.value.length) % matches.value.length;
  results.value
    ?.querySelectorAll("a")
    [highlight.value]?.scrollIntoView({ block: "nearest" });
}
function choose() {
  if (searching.value || failed.value) return;
  results.value?.querySelectorAll("a")[highlight.value]?.click();
}
const query = ref(""),
  matches = ref<ChatSummary[]>([]),
  searching = ref(false),
  failed = ref(false);
const removing = ref<ChatSummary>(),
  deleteFiles = ref(false);
const links = [
  { to: "/", key: "newChat", icon: SquarePen },
  { to: "/documents", key: "myDocuments", icon: FileText },
  { to: "/scheduled-tasks", key: "scheduledTasks", icon: Clock3 },
  { to: "/skills", key: "skills", icon: Grid2x2 },
];
function toggle() {
  if (mobile.value) mobile.value = false;
  else if (matchMedia("(max-width:767px)").matches) mobile.value = true;
  else {
    collapsed.value = !collapsed.value;
    localStorage.setItem("sidebar", collapsed.value ? "collapsed" : "open");
  }
}
function fresh() {
  mobile.value = false;
  if (route.name === "home") chat.newChat();
  else router.push("/");
}
function keys(event: KeyboardEvent) {
  if (event.key === "Escape") mobile.value = false;
  if (!event.ctrlKey && !event.metaKey) return;
  if (event.key.toLowerCase() === "k") {
    event.preventDefault();
    search.value = true;
  }
  if (event.key === "b") {
    event.preventDefault();
    toggle();
  }
  if (event.key.toLowerCase() === "o" && event.shiftKey) {
    event.preventDefault();
    fresh();
  }
}
async function createProject() {
  const id = await projects.create();
  if (id) await router.push("/projects/" + id);
}
async function rename(item: ChatSummary) {
  const title = await inputName(t("documents.rename"), item.title, 256);
  if (title && title !== item.title) await chat.renameChat(item.id, title);
}
async function remove() {
  const item = removing.value;
  if (!item) return;
  await chat.deleteChat(item.id, deleteFiles.value);
  if (route.params.id === item.id) await router.replace("/");
  removing.value = undefined;
}
watch([search, query, retry], ([open, q], _, cleanup) => {
  if (!open) {
    query.value = "";
    return;
  }
  highlight.value = 0;
  failed.value = false;
  searching.value = true;
  const ctl = new AbortController();
  const timer = setTimeout(async () => {
    try {
      matches.value = (
        await apiFetch<{ chats: ChatSummary[] }>(
          "/api/history/search?q=" + encodeURIComponent(q),
          { signal: ctl.signal },
        )
      ).chats;
    } catch {
      if (!ctl.signal.aborted) failed.value = true;
    } finally {
      if (!ctl.signal.aborted) searching.value = false;
    }
  }, 180);
  cleanup(() => {
    clearTimeout(timer);
    ctl.abort();
  });
});
watch(
  () => route.fullPath,
  () => {
    mobile.value = false;
    search.value = false;
  },
);
onMounted(() => {
  window.addEventListener("keydown", keys);
  void projects.load();
  void chat.loadHistory().catch(report);
});
onUnmounted(() => {
  projects.closeDialog();
  window.removeEventListener("keydown", keys);
});
</script>
<template>
  <div class="openai-chat">
    <button
      v-if="mobile"
      class="fixed inset-0 z-30 bg-black/30 md:hidden"
      :aria-label="t('common.close')"
      @click="mobile = false"
    />
    <aside
      class="fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:static"
      :class="[small ? 'w-[52px]' : 'w-[260px]', !mobile && 'max-md:hidden']"
    >
      <div
        class="flex items-center justify-between pb-4 pt-3"
        :class="small ? 'px-1.5' : 'px-3'"
      >
        <RouterLink
          v-if="!small"
          class="ml-2 flex h-10 flex-1 items-center text-[16px] font-semibold tracking-[-.03em] text-sidebar-accent-foreground"
          to="/"
          @click.prevent="fresh"
          >PiWork</RouterLink
        >
        <button
          v-if="!small"
          class="icon size-9"
          :title="t('appSidebar.search')"
          @click="search = true"
        >
          <Search class="size-[18px]!" />
        </button>
        <button
          class="icon group relative"
          :class="small ? 'size-10!' : 'size-9!'"
          :title="
            t(small ? 'appSidebar.openSidebar' : 'appSidebar.collapseSidebar')
          "
          @click="toggle"
        >
          <template v-if="small"
            ><img
              src="/piwork-logo.svg"
              class="size-6 group-hover:opacity-0 group-focus-visible:opacity-0"
              alt="" /><PanelLeftOpen
              class="absolute size-5! opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" /></template
          ><PanelLeftClose v-else class="size-[18px]!" />
        </button>
      </div>
      <div
        class="flex-1 overflow-y-auto overflow-x-hidden px-2"
        @scroll="chat.moreHistory($event)"
      >
        <nav class="grid gap-0.5" :class="small && 'compact'">
          <button
            v-if="small"
            class="side"
            :title="t('appSidebar.search')"
            @click="search = true"
          >
            <Search />
          </button>
          <RouterLink
            v-for="link in links"
            :key="link.to"
            class="side"
            :class="{ selected: route.path === link.to }"
            :title="t('appSidebar.' + link.key)"
            :to="link.to"
            @click="link.to === '/' && route.name === 'home' && fresh()"
            ><component :is="link.icon" /><span v-if="!small">{{
              t("appSidebar." + link.key)
            }}</span></RouterLink
          >
        </nav>
        <section v-if="!small" class="mt-8">
          <div
            class="mx-3 mb-1 flex h-6 items-center justify-between text-[13px] font-medium text-muted-foreground"
          >
            <RouterLink to="/projects">{{
              t("appSidebar.projects")
            }}</RouterLink><button
              class="icon size-7"
              :title="t('appSidebar.addProject')"
              @click="createProject"
            >
              <Plus />
            </button>
          </div>
          <RouterLink
            class="side h-9!"
            v-for="project in projects.list"
            :key="project.id"
            :class="{ selected: project.id === route.params.projectId }"
            :to="'/projects/' + project.id"
            ><Folder /><span class="min-w-0 flex-1 truncate">{{
              project.name
            }}</span>
            <span
              v-if="project.isOwner === false"
              class="shrink-0 rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[10px] leading-4 text-muted-foreground"
              >{{ t("projects.sharedBadge") }}</span
            ></RouterLink
          >
          <div class="mt-10">
            <button
              class="mb-1 flex h-6 w-full items-center justify-between px-3 text-[13px] font-medium text-muted-foreground"
              @click="search = true"
            >
              {{ t("chat.recent") }} <ChevronRight :size="16" />
            </button>
            <p v-if="!chat.chats.length" class="muted px-3 py-2 text-[13px]">
              {{ t("chat.yourTaskHistoryWillAppearHere") }}
            </p>
            <div
              v-for="item in chat.chats"
              :key="item.id"
              class="group flex h-9 items-center gap-1 rounded-[10px] pl-3 pr-1 hover:bg-sidebar-accent/65"
              :class="{ selected: item.id === route.params.id }"
            >
              <RouterLink
                :to="'/chat/' + item.id"
                class="min-w-0 flex-1 truncate"
                :title="item.title"
                >{{ item.title || t("chat.newChat") }}</RouterLink
              >
              <Users v-if="item.sharedWithMe" :size="15" />
              <ElPopover
                v-else
                placement="bottom-start"
                trigger="click"
                :show-arrow="false"
                :width="176"
              >
                <template #reference
                  ><button
                    class="icon size-7 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                    :aria-label="t('common.moreActions')"
                  >
                    <Ellipsis /></button
                ></template>
                <button class="item" @click="rename(item)">
                  <Pencil />{{ t("documents.rename") }}
                </button>
                <button
                  class="item danger"
                  @click="
                    removing = item;
                    deleteFiles = false;
                  "
                >
                  <Trash2 />{{ t("common.delete") }}
                </button>
              </ElPopover>
            </div>
          </div>
        </section>
      </div>
      <div :class="small ? 'p-1' : 'p-3'"><UserMenu :collapsed="small" /></div>
    </aside>
    <section class="flex min-w-0 flex-1 flex-col">
      <header
        class="flex h-12 shrink-0 items-center gap-3 border-b px-3 md:hidden"
      >
        <button class="icon" :title="t('common.toggleSidebar')" @click="toggle">
          <Menu /></button
        ><strong class="flex-1">PiWork</strong
        ><button class="icon" :title="t('chat.newChat')" @click="fresh">
          <SquarePen />
        </button>
      </header>
      <main class="min-h-0 flex-1 overflow-auto"><RouterView /></main>
    </section>
    <ElDialog
      :model-value="!!projects.dialog"
      width="420"
      :title="
        t(
          projects.dialog?.project
            ? 'projects.renameTitle'
            : 'projects.createTitle',
        )
      "
      @open="projectName = projects.dialog?.project?.name || ''"
      @close="projects.closeDialog()"
      :close-on-click-modal="!savingProject"
      :close-on-press-escape="!savingProject"
      :show-close="!savingProject"
      destroy-on-close
    >
      <p v-if="!projects.dialog?.project" class="dialog-description">
        {{ t("projects.createDescription") }}
      </p>
      <form @submit.prevent="saveProject">
        <label class="label py-2 leading-[14px]"
          >{{ t("projects.nameLabel")
          }}<input
            class="field"
            maxlength="128"
            required
            v-model="projectName"
            :placeholder="t('projects.namePlaceholder')"
        /></label>
        <div class="dialog-actions mt-2">
          <button
            type="button"
            class="btn cancel"
            @click="projects.closeDialog()"
            :disabled="savingProject"
          >
            {{ t("common.cancel") }}
          </button>
          <button
            class="btn solid"
            :disabled="!projectName.trim() || savingProject"
          >
            {{
              t(
                projects.dialog?.project
                  ? "projects.saveAction"
                  : "projects.createAction",
              )
            }}
          </button>
        </div>
      </form>
    </ElDialog>
    <ElDialog
      v-model="search"
      :title="t('chatSearch.title')"
      width="720"
      modal-class="search-overlay"
      :show-close="false"
      @opened="searchInput?.focus()"
      destroy-on-close
    >
      <div class="flex items-center gap-3 px-6 py-4">
        <input
          ref="searchInput"
          class="h-8 flex-1 bg-transparent text-sm outline-none"
          :aria-label="t('chatSearch.title')"
          v-model="query"
          :placeholder="t('chatSearch.placeholder')"
          maxlength="200"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="choose"
        />
        <button
          class="icon"
          :aria-label="t('common.close')"
          @click="search = false"
        >
          <X />
        </button>
      </div>
      <div
        ref="results"
        class="h-[min(388px,60dvh)] overflow-auto px-4 pb-8"
        :aria-busy="searching"
      >
        <div
          class="muted py-12 text-center"
          v-if="searching || failed || !matches.length"
        >
          {{
            t(
              failed
                ? "chatSearch.error"
                : searching
                  ? "chatSearch.loading"
                  : query.trim()
                    ? "chatSearch.empty"
                    : "chatSearch.noHistory",
            )
          }}
          <button v-if="failed" class="btn" @click="retry++">
            {{ t("chatSearch.retry") }}
          </button>
        </div>
        <template v-else>
          <p class="muted px-2 pt-3 pb-2">
            {{ t(query.trim() ? "chatSearch.results" : "chatSearch.recent") }}
          </p>
          <RouterLink
            v-for="(item, i) in matches"
            :key="item.id"
            class="flex min-h-12 items-center gap-4 rounded-lg px-3 py-3"
            :class="i === highlight && 'bg-accent/60'"
            :to="'/chat/' + item.id"
            @mousemove="highlight = i"
            @click="search = false"
          >
            <MessageCircle :size="16" />
            <div class="min-w-0 flex-1">
              <p class="truncate">{{ item.title }}</p>
              <p
                v-if="item.snippet"
                class="truncate text-xs text-muted-foreground"
              >
                {{ item.snippet }}
              </p>
            </div>
            <span
              v-if="item.sharedWithMe"
              class="text-xs text-muted-foreground"
              >{{ t("chatSearch.shared") }}</span
            >
          </RouterLink></template
        >
      </div></ElDialog
    >
    <ElDialog
      :model-value="!!removing"
      :title="t('chat.deleteChatTitle')"
      @close="removing = undefined"
    >
      <p>
        {{ t("chat.deleteChatDescription", { title: removing?.title || "" }) }}
      </p>
      <label class="my-3 flex gap-2"
        ><input type="checkbox" v-model="deleteFiles" />{{
          t("chat.deleteChatFiles")
        }}</label
      >
      <p class="muted">{{ t("chat.deleteChatFilesHint") }}</p>
      <template #footer
        ><button class="btn" @click="removing = undefined">
          {{ t("common.cancel") }}
        </button>
        <button class="btn danger" @click="remove">
          {{ t("common.delete") }}
        </button></template
      >
    </ElDialog>
  </div>
</template>
<style scoped>
.side {
  display: flex;
  height: 40px;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border-radius: 10px;
  white-space: nowrap;
}
.side:hover {
  background: color-mix(in srgb, var(--sidebar-accent) 65%, transparent);
}
.side:has(svg:only-child) {
  justify-content: center;
  padding: 0;
}
.side svg {
  width: 18px;
  height: 18px;
  color: var(--muted-foreground);
}
.compact .side {
  height: 36px;
}
.compact .side svg {
  width: 20px;
  height: 20px;
  stroke-width: 1.7;
  color: var(--foreground);
}
.side:hover svg {
  color: var(--foreground);
}
.selected,
.side.selected {
  background: var(--sidebar-accent);
  color: var(--sidebar-accent-foreground);
  font-weight: 500;
}
.selected svg {
  color: inherit;
}
</style>
