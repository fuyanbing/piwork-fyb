<script setup lang="ts">
import { useRoute } from "vue-router";
import { ref, watch } from "vue";
import { ElMessageBox } from "element-plus";
import { Package, Trash2, Upload, Search } from "lucide-vue-next";
import State from "../../components/State.vue";
import { apiFetch } from "../../api/client";
import { useResource, request, confirmAction } from "../../composables/actions";
import { t } from "../../i18n";
import SearchServices from "./SearchServices.vue";
type PackageInfo = {
  id: string;
  source: string;
  name: string;
  version: string;
  system: boolean;
  installedSkills: string[];
};
type Entry = { name: string; version: string; description: string };
const api = "/api/admin/pi-packages";
const { data, loading, error, load } = useResource<{ packages: PackageInfo[] }>(
  () => api,
  { packages: [] },
);
const route = useRoute(),
  builtin = ref(route.query.view === "search");
watch(
  () => route.query.view,
  (v) => (builtin.value = v === "search"),
);
const query = ref(""),
  source = ref(""),
  file = ref<HTMLInputElement>(),
  busy = ref(false),
  finding = ref(false);
const catalog = ref<Entry[]>([]),
  total = ref(0),
  catalogError = ref(""),
  revision = ref(0);
const tr = (k: string) => t("piPackages." + k);
let generation = 0;
async function search(more = false) {
  const current = ++generation;
  finding.value = true;
  catalogError.value = "";
  try {
    const result = await apiFetch<{ items: Entry[]; total: number }>(
      api +
        "/catalog?q=" +
        encodeURIComponent(query.value) +
        "&offset=" +
        (more ? catalog.value.length : 0),
    );
    if (current === generation) {
      catalog.value = more ? [...catalog.value, ...result.items] : result.items;
      total.value = result.total;
    }
  } catch (e) {
    if (current === generation)
      catalogError.value = e instanceof Error ? e.message : tr("noResults");
  } finally {
    if (current === generation) finding.value = false;
  }
}
watch(
  query,
  (_, __, cleanup) => {
    const timer = setTimeout(() => search(), 400);
    cleanup(() => clearTimeout(timer));
  },
  { immediate: true },
);
async function mutate(method: string, body: unknown, path = "") {
  busy.value = true;
  try {
    await request(api + path, method, body);
    revision.value++;
    source.value = "";
    await load();
  } finally {
    busy.value = false;
  }
}
async function install(value: string) {
  if (!value || busy.value) return;
  const accepted = await ElMessageBox.confirm(
    tr("extensionSecurityNote"),
    t("piPackages.installDialogTitle", { name: value }),
    {
      confirmButtonText: tr("installConfirm"),
      cancelButtonText: t("common.cancel"),
      type: "warning",
    },
  ).then(
    () => true,
    () => false,
  );
  if (accepted) await mutate("POST", { source: value });
}
async function remove(p: PackageInfo) {
  if (
    await confirmAction(
      t("piPackages.uninstallDialogTitle", { name: p.name }),
      t("piPackages.uninstallDialogDescription", {
        name: p.name,
        count: p.installedSkills.length,
      }),
    )
  )
    await mutate("DELETE", { source: p.source });
}
async function upload() {
  const item = file.value?.files?.[0];
  if (!item) return;
  const form = new FormData();
  form.append("file", item);
  if (file.value) file.value.value = "";
  await mutate("POST", form, "/upload");
}
</script>
<template>
  <header class="toolbar">
    <h1 class="heading mr-auto">{{ t("admin.piPluginsTitle") }}</h1>
    <input
      type="file"
      accept=".zip"
      hidden
      ref="file"
      @change="upload"
    /><button
      v-if="builtin"
      class="btn"
      :disabled="busy"
      @click="file?.click()"
    >
      <Upload />{{ tr("uploadSearch") }}
    </button>
  </header>
  <p class="muted mt-2 mb-6">{{ t("admin.piPluginsDescription") }}</p>
  <p class="panel p-3 mb-5 muted">{{ tr("extensionSecurityNote") }}</p>
  <nav class="toolbar mb-5 border-b">
    <button
      v-for="system in [false, true]"
      :key="String(system)"
      class="p-3"
      :class="builtin === system ? 'border-b-2 border-foreground' : 'muted'"
      @click="builtin = system"
    >
      {{ tr(system ? "searchBadge" : "all") }}
    </button>
  </nav>
  <SearchServices v-if="builtin" :key="revision" />
  <template v-else>
    <State :loading="loading" :error="error" @retry="load"
      ><section class="panel my-5">
        <h2 class="panel-title">{{ tr("installedTitle") }}</h2>
        <div
          v-for="p in data.packages.filter((pkg) => !pkg.system)"
          :key="p.id"
          class="row"
        >
          <Package :size="18" /><strong class="mr-auto">{{ p.name }}</strong
          ><span>{{ p.version }}</span
          ><button class="icon" :disabled="busy" @click="remove(p)">
            <Trash2 />
          </button>
        </div>
        <p
          v-if="!data.packages.some((pkg) => !pkg.system)"
          class="muted p-16 text-center"
        >
          {{ tr("installedEmptyTitle")
          }}<small class="block mt-2">{{
            tr("installedEmptyDescription")
          }}</small>
        </p>
      </section></State
    >
    <section class="panel p-5">
      <h2 class="text-base font-semibold">{{ tr("discoverTitle") }}</h2>
      <p class="muted my-3">{{ tr("discoverDescription") }}</p>
      <form class="mb-4 flex gap-3" @submit.prevent="install(source)">
        <input
          class="field"
          v-model.trim="source"
          :placeholder="tr('installSourcePlaceholder')"
          required
        /><button class="btn solid" :disabled="busy">
          {{ tr("installFromSource") }}
        </button>
      </form>
      <label class="field mb-4 flex max-w-sm items-center gap-2"
        ><Search :size="15" /><input
          class="w-full outline-none"
          v-model="query"
          :placeholder="tr('searchPlaceholder')"
      /></label>
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <article
          class="panel flex flex-col gap-3 p-4"
          v-for="p in catalog"
          :key="p.name"
        >
          <strong class="truncate">{{ p.name }}</strong>
          <p class="muted line-clamp-3 flex-1">{{ p.description }}</p>
          <button
            class="btn"
            :disabled="busy || data.packages.some((row) => row.name === p.name)"
            @click="
              install('npm:' + p.name + (p.version ? '@' + p.version : ''))
            "
          >
            {{ tr("install") }}
          </button>
        </article>
      </div>
      <p v-if="finding" class="muted p-5">{{ tr("catalogLoading") }}</p>
      <button v-else-if="catalogError" class="btn" @click="search()">
        {{ tr("retryCatalog") }}</button><button
        v-else-if="catalog.length && total > catalog.length"
        class="btn mt-5"
        @click="search(true)"
      >
        {{ tr("loadMore") }}
      </button>
    </section></template
  >
</template>
