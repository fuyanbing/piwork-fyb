<script setup lang="ts">
import { useRoute } from "vue-router";
import { computed, ref, watch } from "vue";
import { ElDialog, ElMessage } from "element-plus";
import { Package, Trash2, Upload, Search, LoaderCircle } from "lucide-vue-next";
import State from "../../components/State.vue";
import { apiFetch } from "../../api/client";
import { useResource, request, confirmAction } from "../../composables/actions";
import { t } from "../../i18n";
import { isBuiltinSource } from "../../../../server/lib/pi-packages/sources";
import SearchServices from "./SearchServices.vue";
type PackageInfo = {
  id: string;
  source: string;
  name: string;
  version: string;
  system: boolean;
  installedSkills: string[];
  resourceSummary?: { webSearch?: { name: string } };
};
type Entry = {
  displayName?: string;
  publisher?: string;
  keywords?: string[];
  name: string;
  version: string;
  description: string;
};
const api = "/api/admin/pi-packages";
const { data, loading, error, load } = useResource<{ packages: PackageInfo[] }>(
  () => api,
  { packages: [] },
);
const route = useRoute();
const builtin = computed(
  () =>
    route.query.view === "search" || route.query.capability === "web-search",
);
const visiblePackages = computed(() =>
  data.value.packages.filter((p) => !isBuiltinSource(p.source)),
);
const installedNames = computed(
  () => new Set(data.value.packages.map((p) => p.name)),
);
const installing = ref<{ source: string; name: string; search: boolean }>();
const uploading = ref(false);
const configuring = ref<string>();
const selected = ref<File>();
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
        (more ? catalog.value.length : 0) +
        (builtin.value ? "&capability=web-search" : ""),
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
  [query, builtin],
  (_, __, cleanup) => {
    ++generation;
    finding.value = true;
    const timer = setTimeout(() => search(), 300);
    cleanup(() => clearTimeout(timer));
  },
  { immediate: true },
);
async function mutate(method: string, body: unknown, path = "") {
  busy.value = true;
  try {
    const result = await request<Partial<PackageInfo> | null>(
      api + path,
      method,
      body,
    );
    revision.value++;
    source.value = "";
    await load();
    if (
      method === "POST" &&
      result?.id &&
      (path === "/upload" || result.resourceSummary?.webSearch)
    )
      configuring.value = result.id;
  } finally {
    busy.value = false;
  }
}
function install(value: string, name = value.replace(/^npm:/, "")) {
  if (!value || busy.value) return;
  installing.value = { source: value, name, search: builtin.value };
}
async function confirmInstall() {
  const target = installing.value;
  if (!target || busy.value) return;
  await mutate("POST", {
    source: target.source,
    capability: target.search ? "web-search" : undefined,
  });
  installing.value = undefined;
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
function chooseFile() {
  const item = file.value?.files?.[0];
  if (file.value) file.value.value = "";
  selected.value = undefined;
  if (!item) return;
  if (!item.name.toLowerCase().endsWith(".zip"))
    return ElMessage.error(tr("uploadNotZip"));
  if (item.size > 256 * 1024)
    return ElMessage.error(t("piPackages.uploadTooLarge", { kb: 256 }));
  selected.value = item;
}
async function upload() {
  if (!selected.value || busy.value) return;
  const form = new FormData();
  form.append("file", selected.value);
  await mutate("POST", form, "/upload");
  uploading.value = false;
}
</script>
<template>
  <header>
    <h1 class="heading">{{ t("admin.piPluginsTitle") }}</h1>
    <p class="muted mt-1.5">{{ t("admin.piPluginsDescription") }}</p>
  </header>
  <p class="panel mt-4 px-5 py-3.5 text-[13px] text-muted-foreground">
    {{ tr("extensionSecurityNote") }}
  </p>
  <nav class="mt-5 mb-6 flex gap-1 text-sm">
    <RouterLink
      v-for="system in [false, true]"
      :key="String(system)"
      :to="{
        path: '/admin/tools',
        query: {
          view: 'pi-plugins',
          capability: system ? 'web-search' : undefined,
        },
      }"
      class="rounded-lg px-3 py-1.5"
      :class="
        builtin === system
          ? 'bg-muted font-medium'
          : 'text-muted-foreground hover:bg-muted'
      "
    >
      {{ tr(system ? "searchBadge" : "all") }}
    </RouterLink>
  </nav>
  <SearchServices
    v-if="builtin || configuring"
    :dialog-only="!builtin"
    v-model:channel-id="configuring"
    :key="revision"
    :packages="data.packages"
    @remove="
      (id) => {
        const entry = data.packages.find((p) => p.id === id);
        if (entry && !entry.system) remove(entry);
      }
    "
  />
  <State v-if="!builtin" :loading="loading" :error="error" @retry="load">
    <section class="panel">
      <h2 class="border-b px-4 py-3 text-sm font-medium">
        {{ tr("installedTitle") }}
      </h2>
      <div v-for="p in visiblePackages" :key="p.id" class="row">
        <Package :size="18" /><strong class="mr-auto">{{ p.name }}</strong
        ><span>{{ p.version }}</span>
        <button
          v-if="p.resourceSummary?.webSearch"
          class="btn"
          @click="configuring = p.id"
        >
          {{ tr("configureSearch") }}
        </button>
        <button
          v-if="!p.system"
          class="icon"
          :aria-label="tr('uninstall')"
          :disabled="busy"
          @click="remove(p)"
        >
          <Trash2 />
        </button>
      </div>

      <div v-if="!visiblePackages.length" class="px-6 py-12 text-center">
        <span
          class="mx-auto grid size-12 place-items-center rounded-xl border bg-muted/40 text-muted-foreground"
          ><Package :size="20"
        /></span>
        <p class="mt-4 text-sm font-medium">{{ tr("installedEmptyTitle") }}</p>
        <p class="mt-1 text-[13px] text-muted-foreground">
          {{ tr("installedEmptyDescription") }}
        </p>
      </div>
    </section>
  </State>
  <section class="mt-8">
    <h2 class="text-sm font-medium">{{ tr("discoverTitle") }}</h2>
    <p class="mt-1 text-[13px] text-muted-foreground">
      {{ tr(builtin ? "searchDiscoverDescription" : "discoverDescription") }}
    </p>
    <div class="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <label class="relative flex-1">
        <Search
          :size="16"
          class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          class="field pl-9!"
          type="search"
          v-model="query"
          :aria-label="tr('searchPlaceholder')"
          :placeholder="tr('searchPlaceholder')"
        />
      </label>
      <form
        class="flex flex-col gap-2 sm:flex-row"
        @submit.prevent="install(source)"
      >
        <input
          class="field sm:w-72!"
          v-model.trim="source"
          :aria-label="tr('installSourcePlaceholder')"
          :placeholder="tr('installSourcePlaceholder')"
          required
        />
        <button class="btn" :disabled="busy">
          {{ tr("installFromSource") }}
        </button>
      </form>
      <button
        v-if="builtin"
        class="btn"
        @click="uploading = true"
        :disabled="busy"
      >
        <Upload />{{ tr("uploadSearch") }}
      </button>
    </div>
    <div
      v-if="catalogError"
      class="panel mt-4 toolbar px-5 py-6 justify-between"
    >
      <span class="muted">{{ catalogError }}</span><button
        class="btn"
        @click="search()"
      >
        {{ tr("retryCatalog") }}
      </button>
    </div>
    <div v-else-if="finding" class="panel toolbar muted mt-4 px-5 py-8">
      <LoaderCircle :size="16" class="animate-spin" />{{ tr("catalogLoading") }}
    </div>
    <template v-else-if="catalog.length">
      <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <article class="panel p-4" v-for="p in catalog" :key="p.name">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate font-medium">{{ p.displayName ?? p.name }}</p>
              <p class="mt-0.5 text-xs text-muted-foreground">
                {{ p.version ? "v" + p.version : ""
                }}{{ p.publisher ? " · " + p.publisher : "" }}
              </p>
            </div>
            <button
              class="btn min-h-8! rounded-md! text-xs"
              :class="!installedNames.has(p.name) && 'solid'"
              :disabled="busy || installedNames.has(p.name)"
              @click="
                install(
                  'npm:' + p.name + (p.version ? '@' + p.version : ''),
                  p.name,
                )
              "
            >
              {{
                tr(installedNames.has(p.name) ? "installedLabel" : "install")
              }}
            </button>
          </div>
          <p
            class="mt-2 line-clamp-3 min-h-10 text-[13px] text-muted-foreground"
          >
            {{ p.description }}
          </p>
          <div
            v-if="p.keywords?.includes('piwork-web-search')"
            class="toolbar mt-2 justify-between"
          >
            <span class="badge">{{ tr("searchBadge") }}</span>
            <a
              class="text-xs text-muted-foreground hover:underline"
              :href="'https://www.npmjs.com/package/' + p.name"
              target="_blank"
              rel="noopener noreferrer"
              >{{ tr("details") }} ↗</a
            >
          </div>
        </article>
      </div>
      <button
        v-if="total > catalog.length"
        class="btn mt-4 mx-auto flex!"
        @click="search(true)"
      >
        {{ tr("loadMore") }}
      </button>
    </template>
    <p v-else class="panel muted mt-4 py-12 text-center">
      {{ tr("noResults") }}
    </p>
  </section>
  <ElDialog
    :model-value="!!installing"
    width="448"
    :close-on-click-modal="!busy"
    :show-close="!busy"
    :close-on-press-escape="!busy"
    @close="installing = undefined"
    :title="
      t('piPackages.installDialogTitle', { name: installing?.name ?? '' })
    "
  >
    <p class="dialog-description">{{ tr("installDialogDescription") }}</p>
    <p
      class="rounded-[10px] bg-muted/50 px-3 py-2.5 font-mono text-[13px] text-muted-foreground"
    >
      {{ installing?.source }}
    </p>
    <template #footer
      ><button
        class="btn rounded-full!"
        :disabled="busy"
        @click="installing = undefined"
      >
        {{ t("common.cancel") }}</button
      ><button class="btn solid" :disabled="busy" @click="confirmInstall">
        {{ tr(busy ? "installing" : "installConfirm") }}
      </button></template
    >
  </ElDialog>
  <ElDialog
    v-model="uploading"
    width="448"
    :close-on-click-modal="!busy"
    :show-close="!busy"
    :close-on-press-escape="!busy"
    @closed="selected = undefined"
    :title="tr('uploadDialogTitle')"
  >
    <p class="dialog-description">{{ tr("uploadDialogDescription") }}</p>
    <input
      type="file"
      hidden
      ref="file"
      accept=".zip,application/zip"
      @change="chooseFile"
    />
    <div class="toolbar gap-3">
      <button class="btn" :disabled="busy" @click="file?.click()">
        <Upload />{{ tr("uploadChooseFile") }}
      </button>
      <span class="truncate font-mono text-[13px] text-muted-foreground">{{
        selected?.name
      }}</span>
    </div>
    <template #footer
      ><button
        class="btn rounded-full!"
        :disabled="busy"
        @click="uploading = false"
      >
        {{ t("common.cancel") }}</button
      ><button class="btn solid" :disabled="busy || !selected" @click="upload">
        {{ tr(busy ? "uploading" : "uploadConfirm") }}
      </button></template
    >
  </ElDialog>
</template>
