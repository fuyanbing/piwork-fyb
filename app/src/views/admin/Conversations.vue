<script setup lang="ts">
import { ref, watch, reactive, computed } from "vue";
import { useRoute } from "vue-router";
import { ElDialog, ElDrawer } from "element-plus";
import {
  RefreshCw,
  Copy,
  ArrowUp,
  ArrowDown,
  Search,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
} from "lucide-vue-next";
import { apiFetch } from "../../api/client";
import ConversationModels from "../../components/ConversationModels.vue";
import ConversationMessages from "../../components/ConversationMessages.vue";
import { t } from "../../i18n";
import { useResource, copy } from "../../composables/actions";
import State from "../../components/State.vue";

const fields = ["input", "output", "cacheRead", "cacheWrite"] as const;
type Row = {
  createdAt: string;
  unrecordedRuns: number;
  usageRecordedMessages: number;
  completedMessages: number;
  id: string;
  title: string;
  userName: string;
  userEmail: string;
  projectName?: string;
  status: string;
  messageCount: number;
  updatedAt: string;
  models: {
    key: string;
    name: string;
    providerKey?: string;
    providerName?: string;
    source: string;
  }[];
  usage?: Record<(typeof fields)[number] | "totalTokens", number> | null;
};
type Detail = {
  page: number;
  record: Row;
  total: number;
  messages: { id: string; role: string; createdAt: string; text: string }[];
};
type Result = {
  page?: number;
  items: Row[];
  total: number;
  projects: { name: string; id: string }[];
  models: { name: string; key: string }[];
};
const path = "/api/admin/conversations";
const tr = (key: string) => t("conversations." + key);
const page = ref(1),
  size = ref(10),
  search = ref(""),
  selected = ref(""),
  full = ref(false),
  current = ref(1);
const filters = reactive({
  query: "",
  days: "7",
  model: "all",
  project: "all",
  status: "all",
  sort: "desc",
});
const { data, error, loading, load } = useResource<Result>(
  () =>
    path +
    "?" +
    new URLSearchParams({
      ...filters,
      page: String(page.value),
      pageSize: String(size.value),
    }),
  { items: [], total: 0, projects: [], models: [] },
);
watch([filters, size], () => (page.value = 1), { flush: "sync" });
watch(search, (v, _, cleanup) => {
  const timer = setTimeout(() => (filters.query = v), 350);
  cleanup(() => clearTimeout(timer));
});
const pages = computed(() =>
  Math.max(1, Math.ceil(data.value.total / size.value)),
);
const currentPage = computed(() => data.value.page ?? page.value);
const pageNumbers = computed(() =>
  Array.from(
    { length: Math.min(5, pages.value) },
    (_, i) => Math.max(1, Math.min(currentPage.value - 2, pages.value - 4)) + i,
  ),
);
const detail = ref<Detail>();
const record = computed(() => detail.value?.record);
const transcript = ref<Detail>();
const inspectError = ref(false),
  fullError = ref(false);
const route = useRoute();
watch(
  () => route.query.id,
  (id) => (selected.value = typeof id === "string" ? id : ""),
  { immediate: true },
);
watch(
  selected,
  (id, _, cleanup) => {
    detail.value = undefined;
    inspectError.value = false;
    full.value = false;
    if (!id) return;
    const controller = new AbortController();
    cleanup(() => controller.abort());
    apiFetch<Detail>(path + "/" + encodeURIComponent(id) + "?preview=1", {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) detail.value = result;
      })
      .catch(() => {
        if (!controller.signal.aborted) inspectError.value = true;
      });
  },
  { immediate: true },
);
watch([full, current, selected], ([open, p, id], _, cleanup) => {
  transcript.value = undefined;
  fullError.value = false;
  if (!id || !open) return;
  const controller = new AbortController();
  cleanup(() => controller.abort());
  apiFetch<Detail>(path + "/" + encodeURIComponent(id) + "?page=" + p, {
    signal: controller.signal,
  })
    .then((result) => {
      if (!controller.signal.aborted) transcript.value = result;
    })
    .catch(() => {
      if (!controller.signal.aborted) fullError.value = true;
    });
});
function stamp(v: string) {
  return v?.slice(0, 16).replace("T", " ") || "—";
}
function partial(c: Row) {
  return c.unrecordedRuns > 0 || c.usageRecordedMessages < c.completedMessages;
}
function tokens(c: Row) {
  return c.usage?.totalTokens?.toLocaleString("en-US") ?? tr("unknown");
}
function stateColor(status: string) {
  return status === "failed"
    ? "bg-destructive"
    : ["none", "aborted"].includes(status)
      ? "bg-muted-foreground"
      : "bg-link";
}
</script>
<template>
  <header class="toolbar">
    <h1 class="heading mr-auto">{{ tr("heading") }}</h1>
  </header>
  <p class="muted mt-2 mb-5 leading-6">{{ tr("description") }}</p>
  <div class="toolbar gap-3 mb-5">
    <label class="relative w-full sm:min-w-[260px] sm:flex-1"
      ><Search
        class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      /><input
        class="field rounded-md! pl-9! py-[7px]!"
        :aria-label="tr('search')"
        v-model.trim="search"
        maxlength="200"
        :placeholder="tr('search')"
      />
    </label>
    <select
      class="field max-w-48 w-auto! min-w-[120px]! rounded-md! py-[7px]!"
      :aria-label="tr('state')"
      v-model="filters.status"
    >
      <option value="all">{{ tr("allStatuses") }}</option>
      <option
        v-for="v in [
          'none',
          'queued',
          'starting',
          'running',
          'waiting_user',
          'settled',
          'failed',
          'aborted',
        ]"
        :key="v"
        :value="v"
      >
        {{ tr("status." + v) }}
      </option>
    </select>
    <select
      class="field max-w-48 w-auto! min-w-[120px]! rounded-md! py-[7px]!"
      :aria-label="tr('project')"
      v-model="filters.project"
    >
      <option value="all">{{ tr("allProjects") }}</option>
      <option value="none">{{ tr("noProject") }}</option>
      <option v-for="v in data.projects" :key="v.id" :value="v.id">
        {{ v.name }}
      </option>
    </select>
    <select
      class="field max-w-48 w-auto! min-w-[120px]! rounded-md! py-[7px]!"
      :aria-label="tr('model')"
      v-model="filters.model"
    >
      <option value="all">{{ tr("allModels") }}</option>
      <option v-for="v in data.models" :key="v.key" :value="v.key">
        {{ v.name }}
      </option>
    </select>
    <select
      :aria-label="tr('dateRange')"
      class="field min-w-[120px]! w-auto! rounded-md! py-[7px]!"
      v-model="filters.days"
    >
      <option v-for="v in ['7', '30', '90', 'all']" :key="v" :value="v">
        {{ tr(v === "all" ? "allTime" : "last" + v) }}
      </option></select
    ><button class="btn size-9 px-0!" :title="tr('refresh')" @click="load">
      <RefreshCw />
    </button>
  </div>
  <State :loading="loading" :error="error" @retry="load">
    <section class="panel">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-[13px] [&_td]:p-4">
          <thead class="border-b border-border/60">
            <tr>
              <th
                v-for="k in [
                  'title',
                  'user',
                  'project',
                  'model',
                  'updatedAt',
                  'messageCount',
                  'tokens',
                  'state',
                  'actions',
                ]"
                :key="k"
                class="whitespace-nowrap p-4 font-medium text-muted-foreground"
              >
                <button
                  v-if="k === 'updatedAt'"
                  class="inline-flex gap-2 items-center"
                  @click="
                    filters.sort = filters.sort === 'desc' ? 'asc' : 'desc'
                  "
                >
                  {{ tr(k)
                  }}<component
                    :is="filters.sort === 'desc' ? ArrowDown : ArrowUp"
                    :size="14"
                  />
                </button>
                <template v-else>{{ tr(k) }}</template>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!data.items.length">
              <td colspan="9" class="py-16! text-center text-muted-foreground">
                <MessageSquare class="mx-auto mb-3 size-7" />{{ tr("empty") }}
              </td>
            </tr>
            <tr
              v-for="c in data.items"
              :key="c.id"
              class="border-b border-border/60 hover:bg-accent/40 text-muted-foreground"
              :class="selected === c.id && 'bg-accent/60'"
            >
              <td class="max-w-[220px]">
                <button
                  class="block w-full truncate text-left font-medium text-foreground hover:text-link"
                  :title="c.title"
                  @click="selected = c.id"
                >
                  {{ c.title || tr("view") }}
                </button>
              </td>
              <td class="max-w-[190px] truncate" :title="c.userEmail">
                {{ c.userEmail }}
              </td>
              <td class="max-w-[130px] truncate">
                {{ c.projectName || tr("noProject") }}
              </td>
              <td class="whitespace-nowrap">
                <ConversationModels :models="c.models" compact />
              </td>
              <td class="whitespace-nowrap">{{ stamp(c.updatedAt) }}</td>
              <td class="tabular-nums">{{ c.messageCount }}</td>
              <td class="tabular-nums whitespace-nowrap">
                {{ tokens(c) }}
                <span v-if="c.usage && partial(c)" class="text-xs">{{
                  tr("partial")
                }}</span>
              </td>
              <td>
                <span
                  class="inline-flex items-center gap-2 whitespace-nowrap text-foreground"
                  ><span
                    class="size-2 rounded-full"
                    :class="stateColor(c.status)"
                  />{{ tr("status." + c.status) }}</span
                >
              </td>
              <td>
                <button
                  class="h-8 px-2 text-link whitespace-nowrap hover:underline"
                  @click="selected = c.id"
                >
                  {{ tr("view") }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <footer class="flex flex-wrap items-center justify-between gap-3 p-5">
        <span class="text-[13px] text-muted-foreground">{{
          t("conversations.total", { count: data.total })
        }}</span>
        <nav
          class="flex flex-wrap items-center gap-1"
          :aria-label="tr('pagination')"
        >
          <button
            class="icon border"
            :aria-label="tr('previous')"
            :disabled="currentPage <= 1"
            @click="page = currentPage - 1"
          >
            <ChevronLeft />
          </button>
          <button
            v-for="n in pageNumbers"
            :key="n"
            class="icon"
            :class="n === currentPage && 'border text-foreground'"
            :aria-current="n === currentPage ? 'page' : undefined"
            :aria-label="t('conversations.page', { page: n })"
            @click="page = n"
          >
            {{ n }}
          </button>
          <button
            class="icon border"
            :aria-label="tr('next')"
            :disabled="currentPage >= pages"
            @click="page = currentPage + 1"
          >
            <ChevronRight />
          </button>
        </nav>
        <select
          class="h-9 rounded-md border bg-card px-2"
          v-model.number="size"
          :aria-label="tr('pageSize')"
        >
          <option v-for="n in [10, 20, 50]" :key="n" :value="n">
            {{ t("conversations.perPage", { count: n }) }}
          </option>
        </select>
      </footer>
    </section>
  </State>
  <ElDrawer
    :model-value="!!selected"
    @close="selected = ''"
    :title="tr('details')"
    size="min(520px,100%)"
    class="conversation-detail"
    append-to-body
  >
    <p v-if="inspectError" role="alert" class="error">{{ tr("loadError") }}</p>
    <div v-else-if="record && detail" class="flex flex-col gap-5">
      <dl class="grid grid-cols-[78px_minmax(0,1fr)] gap-3 text-[13px]">
        <template
          v-for="k in [
            'title',
            'user',
            'project',
            'model',
            'createdAt',
            'updatedAt',
            'messageCount',
            'state',
          ] as const"
          :key="k"
        >
          <dt class="text-muted-foreground">{{ tr(k) }}</dt>
          <dd class="min-w-0 break-words">
            <ConversationModels v-if="k === 'model'" :models="record.models" />
            <span
              v-else-if="k === 'state'"
              class="inline-flex gap-2 items-center"
              ><span
                class="size-2 rounded-full"
                :class="stateColor(record.status)"
              />{{ tr("status." + record.status) }}</span
            >
            <template v-else>{{
              k === "project"
                ? record.projectName || tr("noProject")
                : k === "user"
                  ? record.userEmail
                  : k === "createdAt" || k === "updatedAt"
                    ? stamp(record[k])
                    : record[k]
            }}</template>
          </dd>
        </template>
      </dl>
      <section class="grid gap-3 border-y py-5">
        <h3 class="font-semibold">{{ tr("tokenDetails") }}</h3>
        <p>
          {{ tokens(record) }}
          <span
            v-if="record.usage && partial(record)"
            class="text-xs text-muted-foreground"
            >{{ tr("partial") }}</span
          >
        </p>
        <dl class="grid grid-cols-2 gap-2 text-xs">
          <div
            v-for="key in fields"
            :key="key"
            class="grid gap-1 rounded-md bg-muted/40 p-2"
          >
            <dt class="text-muted-foreground">{{ tr("usage." + key) }}</dt>
            <dd class="font-medium tabular-nums">
              {{
                record.usage?.[key]?.toLocaleString("en-US") ?? tr("unknown")
              }}
            </dd>
          </div>
        </dl>
        <p class="text-xs leading-5 text-muted-foreground">
          {{
            t("conversations.usageCoverage", {
              count: record.usageRecordedMessages,
              total: record.completedMessages,
              runs: record.unrecordedRuns,
            })
          }}
        </p>
      </section>
      <h3 class="font-semibold">{{ tr("preview") }}</h3>
      <div class="rounded-lg bg-muted/40 p-3">
        <ConversationMessages :messages="detail.messages" preview />
      </div>
      <button
        class="btn solid rounded-full!"
        @click="
          current = 1;
          full = true;
        "
      >
        {{ tr("fullRecord") }}
      </button>
      <button class="btn rounded-full!" @click="copy(record.id)">
        <Copy />{{ tr("copyId") }}
      </button>
    </div>
    <p v-else role="status">{{ t("common.loading") }}</p>
  </ElDrawer>
  <ElDialog
    v-model="full"
    width="760"
    :title="record?.title || tr('fullRecord')"
    class="conversation-record"
    append-to-body
  >
    <p class="dialog-description">{{ tr("readonly") }}</p>
    <div class="min-h-0 flex-1 overflow-y-auto py-4">
      <p v-if="fullError" role="alert" class="error">{{ tr("loadError") }}</p>
      <ConversationMessages
        v-else-if="transcript"
        :messages="transcript.messages"
      />
      <p v-else role="status">{{ t("common.loading") }}</p>
    </div>
    <div class="toolbar justify-between pt-4">
      <button
        class="btn rounded-full!"
        :disabled="!transcript || transcript.page <= 1"
        @click="current--"
      >
        {{ tr("previous") }}
      </button>
      <span class="text-xs text-muted-foreground">{{
        t("conversations.page", { page: transcript?.page || current })
      }}</span>
      <button
        class="btn rounded-full!"
        :disabled="!transcript || transcript.page * 50 >= transcript.total"
        @click="current++"
      >
        {{ tr("next") }}
      </button>
    </div>
  </ElDialog>
</template>
<style>
.el-overlay .conversation-detail.el-drawer {
  background: var(--card);
  color: var(--foreground);
  --el-drawer-padding-primary: 24px;
}
.conversation-detail .el-drawer__header {
  margin: 0;
  border-bottom: 1px solid var(--border);
  padding: 24px;
  color: var(--foreground);
  font-weight: 500;
}
.conversation-detail .el-drawer__close-btn {
  font-size: 16px;
}
.el-overlay .el-dialog.conversation-record {
  max-height: 85dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.conversation-record .el-dialog__body {
  min-height: 0;
  display: flex;
  flex-direction: column;
}
</style>
