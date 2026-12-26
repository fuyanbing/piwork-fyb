<script setup lang="ts">
import { ref, watch, reactive } from "vue";
import { useRoute } from "vue-router";
import { ElDialog } from "element-plus";
import { RefreshCw, Copy } from "lucide-vue-next";
import { apiFetch } from "../../api/client";
import { t, date } from "../../i18n";
import { useResource, copy } from "../../composables/actions";
import State from "../../components/State.vue";
import Pager from "../../components/Pager.vue";
type Row = {
  id: string;
  title: string;
  userName: string;
  userEmail: string;
  projectName?: string;
  status: string;
  messageCount: number;
  updatedAt: string;
  models: { name: string }[];
  usage?: { totalTokens: number };
};
type Detail = {
  record: Row;
  total: number;
  messages: { id: string; role: string; createdAt: string; text: string }[];
};
type Result = {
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
  detail = ref<Detail>(),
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
watch([filters, size], () => (page.value = 1));
watch(search, (v, _, cleanup) => {
  const timer = setTimeout(() => (filters.query = v), 350);
  cleanup(() => clearTimeout(timer));
});
async function view(id: string, p = 1) {
  current.value = p;
  detail.value = await apiFetch<Detail>(
    path + "/" + encodeURIComponent(id) + "?preview=0&page=" + p,
  );
}
const route = useRoute();
if (typeof route.query.id === "string")
  void view(route.query.id).catch(() => {});
</script>
<template>
  <header class="toolbar">
    <h1 class="heading mr-auto">{{ tr("heading") }}</h1>
  </header>
  <p class="muted mt-2 mb-6">{{ tr("description") }}</p>
  <div class="toolbar mb-4">
    <input
      class="field min-w-48! flex-1"
      v-model.trim="search"
      maxlength="200"
      :placeholder="tr('search')"
    />
    <select class="field max-w-36" v-model="filters.days">
      <option v-for="v in ['7', '30', '90', 'all']" :key="v" :value="v">
        {{ tr(v === "all" ? "allTime" : "last" + v) }}
      </option>
    </select>
    <select class="field max-w-36" v-model="filters.status">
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
    <select class="field max-w-36" v-model="filters.project">
      <option value="all">{{ tr("allProjects") }}</option>
      <option value="none">{{ tr("noProject") }}</option>
      <option v-for="v in data.projects" :key="v.id" :value="v.id">
        {{ v.name }}
      </option>
    </select>
    <select class="field max-w-36" v-model="filters.model">
      <option value="all">{{ tr("allModels") }}</option>
      <option v-for="v in data.models" :key="v.key" :value="v.key">
        {{ v.name }}
      </option>
    </select>
    <button class="btn size-9 px-0!" :title="tr('refresh')" @click="load">
      <RefreshCw />
    </button>
  </div>
  <State :loading="loading" :error="error" @retry="load">
    <section class="panel overflow-auto!">
      <table class="data">
        <thead>
          <tr>
            <th
              v-for="key in [
                'title',
                'user',
                'project',
                'model',
                'state',
                'tokens',
                'messageCount',
              ]"
              :key="key"
            >
              {{ tr(key) }}
            </th>
            <th>
              <button
                @click="filters.sort = filters.sort === 'desc' ? 'asc' : 'desc'"
              >
                {{ tr("updatedAt") }} {{ filters.sort === "desc" ? "↓" : "↑" }}
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in data.items" :key="c.id">
            <td>
              <button
                class="max-w-52 truncate font-medium hover:text-link"
                @click="view(c.id)"
              >
                {{ c.title || tr("view") }}
              </button>
            </td>
            <td>{{ c.userName || c.userEmail }}</td>
            <td>{{ c.projectName || "—" }}</td>
            <td>{{ c.models.map((m) => m.name).join(", ") || "—" }}</td>
            <td>{{ tr("status." + c.status) }}</td>
            <td>{{ c.usage?.totalTokens ?? "—" }}</td>
            <td>{{ c.messageCount }}</td>
            <td>{{ date(c.updatedAt) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!data.items.length" class="muted p-12 text-center">
        {{ tr("empty") }}
      </p>
      <div class="flex flex-wrap items-center px-3">
        <div class="min-w-0 flex-1">
          <Pager v-model="page" :total="data.total" :size="size" />
        </div>
        <select class="field max-w-28" v-model="size">
          <option v-for="v in [10, 20, 50]" :value="v" :key="v">
            {{ t("conversations.perPage", { count: v }) }}
          </option>
        </select>
      </div>
    </section></State
  >
  <ElDialog
    :model-value="!!detail"
    @close="detail = undefined"
    :title="detail?.record.title"
    width="760"
    ><template v-if="detail">
      <p class="mb-3">
        {{ detail.record.userEmail }} · {{ tr("readonly") }}
        <button
          class="icon"
          @click="copy(detail.record.id)"
          :title="tr('copyId')"
        >
          <Copy />
        </button>
      </p>
      <div
        v-for="m in detail.messages"
        :key="m.id"
        class="mb-4 rounded-xl p-4"
        :class="m.role === 'user' && 'bg-muted'"
      >
        <p class="muted mb-2">
          {{
            m.role === "user" ? detail.record.userName || tr("user") : tr("ai")
          }}
          · {{ date(m.createdAt) }}
        </p>
        <div class="whitespace-pre-wrap">{{ m.text || tr("nonText") }}</div>
      </div>
      <Pager
        v-if="detail.total > 50"
        :model-value="current"
        :total="detail.total"
        :size="50"
        @update:model-value="view(detail.record.id, $event)"
      /> </template
  ></ElDialog>
</template>
