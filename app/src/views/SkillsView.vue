<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { ElDialog, ElSwitch, ElMessage } from "element-plus";
import {
  Blocks,
  Search,
  Plus,
  FileText,
  Trash2,
  ArrowUpRight,
} from "lucide-vue-next";
import { apiFetch } from "../api/client";
import { useResource, request, confirmAction } from "../composables/actions";
import { useSessionStore } from "../stores/session";
import { t } from "../i18n";
import State from "../components/State.vue";
type Skill = {
  name: string;
  displayName: string;
  description: string;
  category?: string;
  version?: string;
  source: string;
  enabled?: boolean;
  capabilities?: string[];
};
type Entry = { path: string; name: string; kind: string };
type Preview = {
  token: string;
  candidates: {
    id: string;
    name: string;
    description: string;
    issue?: string;
  }[];
};
const session = useSessionStore(),
  route = useRoute();
const admin = Boolean(route.meta.admin),
  api = "/api/admin/skills",
  path = admin ? api : "/api/skills";
const { data, loading, error, load } = useResource<{ skills: Skill[] }>(
  () => path,
  { skills: [] },
);
const catalog = useResource<{ skills: Skill[]; categories: string[] }>(
  () => "/api/skills/catalog",
  { skills: [], categories: [] },
);
const enabled = ref("all"),
  tab = ref("installed"),
  query = ref(""),
  category = ref(""),
  detail = ref<Skill>(),
  entries = ref<Entry[]>([]),
  content = ref<{ content: string; encoding: string; mimeType: string }>();
const installing = ref(false),
  busy = ref(false),
  link = ref(""),
  preview = ref<Preview>(),
  selected = ref<string[]>([]),
  archive = ref<HTMLInputElement>();
const installed = (s: Skill) =>
  data.value.skills.some((row) => row.name === s.name);
const list = computed(() =>
  (tab.value === "installed"
    ? data.value.skills
    : catalog.data.value.skills
  ).filter(
    (s) =>
      (!category.value ||
        (s.category ||
          catalog.data.value.skills.find((row) => row.name === s.name)
            ?.category) === category.value) &&
      (tab.value !== "installed" ||
        enabled.value === "all" ||
        (s.enabled !== false) === (enabled.value === "enabled")) &&
      [s.name, s.displayName, s.description]
        .join(" ")
        .toLowerCase()
        .includes(query.value.toLowerCase()),
  ),
);
async function change(method: string, body: unknown) {
  busy.value = true;
  try {
    await request(api, method, body);
    await load();
    installing.value = false;
    detail.value = undefined;
  } finally {
    busy.value = false;
  }
}
async function upload() {
  const files = archive.value?.files;
  if (!files?.length) return;
  const form = new FormData();
  for (const f of Array.from(files)) {
    form.append("files", f);
    form.append("paths", f.webkitRelativePath || f.name);
  }
  await change("POST", form);
}
async function inspect() {
  busy.value = true;
  try {
    preview.value = await request<Preview>(api + "/install", "POST", {
      action: "preview",
      installUrl: link.value,
    });
    selected.value = preview.value.candidates
      .filter((c) => !c.issue)
      .map((c) => c.id);
  } finally {
    busy.value = false;
  }
}
async function install() {
  busy.value = true;
  try {
    const { results } = await request<{
      results: { status: string; name: string; issue?: string }[];
    }>(api + "/install", "POST", {
      action: "install",
      selectedIds: selected.value,
      token: preview.value?.token,
    });
    const failed = results.filter((r) => r.status !== "installed");
    if (failed.length)
      ElMessage.error(failed.map((r) => r.name + " " + r.issue).join(", "));
    installing.value = false;
    await load();
  } finally {
    busy.value = false;
  }
}
async function discard() {
  const token = preview.value?.token;
  preview.value = undefined;
  link.value = "";
  if (token) await request(api + "/install", "DELETE", { token });
}
async function remove(s: Skill) {
  if (
    await confirmAction(
      t("skills.confirmDeleteEnterpriseSkill"),
      t("skills.thisWillPermanentlyRemoveAndAllAttached", { name: s.name }),
    )
  )
    await change("DELETE", { name: s.name });
}
async function browse(s: Skill) {
  detail.value = s;
  entries.value = [];
  content.value = undefined;
  if (!installed(s)) return;
  const result = await apiFetch<{ entries: Entry[] }>(
    path + "/" + encodeURIComponent(s.name),
  );
  if (detail.value?.name === s.name)
    entries.value = result.entries.filter((f) => f.kind === "file");
}
async function read(entry: Entry) {
  const result = await apiFetch<{ file: NonNullable<typeof content.value> }>(
    path +
      "/" +
      encodeURIComponent(detail.value!.name) +
      "?path=" +
      encodeURIComponent(entry.path),
  );
  content.value = result.file;
}
</script>
<template>
  <section :class="admin ? '' : 'page'">
    <header class="toolbar">
      <h1 class="heading flex-1">
        {{ t(admin ? "adminSidebar.skillManagement" : "skills.skill") }}
      </h1>
      <button v-if="admin" class="btn solid" @click="installing = true">
        <Plus />{{ t("skills.installSkill") }}
      </button>
    </header>
    <p class="muted mt-2">
      {{
        t(
          admin
            ? "skills.installSearchAndManageEnterpriseSkills"
            : "skills.discoverAndUseAiSkillsToExpand",
        )
      }}
    </p>
    <nav class="toolbar my-6 border-b pb-3">
      <button
        v-for="v in ['installed', 'catalog']"
        :key="v"
        class="btn border-0"
        :class="tab === v && 'bg-muted!'"
        @click="
          tab = v;
          category = '';
        "
      >
        {{
          t(
            v === "installed"
              ? admin
                ? "skills.enterpriseSkills"
                : "skills.enterpriseSkillList"
              : "skills.discoverSkills",
          )
        }}
      </button>
      <span class="badge" v-if="tab === 'installed'">{{ list.length }}</span>
      <select
        class="field max-w-32"
        v-if="admin && tab === 'installed'"
        v-model="enabled"
      >
        <option value="all">{{ t("skills.all") }}</option>
        <option value="enabled">{{ t("common.enabled") }}</option>
        <option value="disabled">{{ t("skills.disabled") }}</option>
      </select>
      <label class="field ml-auto flex max-w-xs items-center gap-2"
        ><Search :size="16" /><input
          class="w-full outline-none"
          v-model="query"
          :placeholder="t('skills.searchSkills')"
      /></label>
    </nav>
    <div class="toolbar mb-5" v-if="tab === 'catalog' || !admin">
      <button
        v-for="(item, i) in catalog.data.value.categories"
        :key="item"
        :class="
          (i ? category === item : !category)
            ? 'btn bg-muted! border-transparent!'
            : 'btn border-transparent!'
        "
        @click="category = i ? item : ''"
      >
        {{ item }}
      </button>
    </div>
    <State
      :loading="loading || catalog.loading.value"
      :error="error || (tab === 'catalog' ? catalog.error.value : '')"
      @retry="
        load();
        catalog.load();
      "
    >
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="s in list"
          :key="s.name"
          class="panel flex flex-col gap-3 p-5"
        >
          <button class="toolbar text-left" @click="browse(s)">
            <span class="rounded-xl bg-muted p-2"><Blocks :size="21" /></span
            ><strong class="min-w-0 flex-1 truncate text-base">{{
              s.displayName || s.name
            }}</strong
            ><ArrowUpRight :size="15" />
          </button>
          <p class="muted line-clamp-3 flex-1">{{ s.description }}</p>
          <div class="toolbar">
            <small class="mr-auto">/{{ s.name }} {{ s.version }}</small>
            <template v-if="installed(s) && admin && tab === 'installed'"
              ><ElSwitch
                :model-value="s.enabled !== false"
                :disabled="busy"
                @change="
                  (enabled) => change('PATCH', { name: s.name, enabled })
                " /><button
                v-if="s.source !== 'pi-package'"
                :disabled="busy"
                class="icon"
                :title="t('skills.uninstallSkill')"
                @click="remove(s)"
              >
                <Trash2 /></button
            ></template>
            <button
              v-else-if="!installed(s) && session.profile?.role === 'admin'"
              class="btn"
              :disabled="busy"
              @click="change('POST', { catalogSkillName: s.name })"
            >
              {{ t("skills.install") }}
            </button>
            <RouterLink
              v-else-if="installed(s)"
              class="btn"
              :to="{ path: '/', query: { prompt: '/' + s.name + ' ' } }"
              >{{ t("chat.newChat") }}</RouterLink
            >
          </div>
        </article>
      </div>
      <p class="muted panel py-24 text-center" v-if="!list.length">
        {{
          t(
            query || category
              ? "skills.noMatchingSkills"
              : "skills.noEnterpriseSkillsYet",
          )
        }}
        <small v-if="!query && !category" class="block mt-2">{{
          t(
            admin
              ? "skills.pickOneFromDiscoverOrUploadAn"
              : "skills.askAnAdministratorToUploadAndEnable",
          )
        }}</small>
      </p>
    </State>
    <ElDialog
      :model-value="!!detail"
      @close="detail = undefined"
      :title="detail?.displayName || detail?.name"
      width="780"
    >
      <p>{{ detail?.description }}</p>
      <div
        v-if="entries.length"
        class="mt-5 grid min-h-72 gap-4 sm:grid-cols-[200px_1fr]"
      >
        <div class="max-h-80 overflow-auto">
          <button
            class="item"
            v-for="item in entries"
            :key="item.path"
            @click="read(item)"
          >
            <FileText /><span class="truncate">{{ item.path }}</span>
          </button>
        </div>
        <pre
          v-if="content?.encoding === 'text'"
          class="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-4 text-xs"
          >{{ content.content }}</pre>
        <img
          v-else-if="content?.mimeType.startsWith('image/')"
          :src="'data:' + content.mimeType + ';base64,' + content.content"
          alt=""
        />
        <p v-else class="muted">{{ t("skills.selectAFileToPreviewIt") }}</p>
      </div>
      <ul v-else>
        <li class="my-2" v-for="item in detail?.capabilities" :key="item">
          {{ item }}
        </li>
      </ul></ElDialog
    >
    <ElDialog
      v-model="installing"
      :title="t('skills.installSkill')"
      @closed="discard"
    >
      <div class="grid gap-4">
        <input
          type="file"
          hidden
          ref="archive"
          accept=".zip"
          @change="upload"
        />
        <button class="btn" @click="archive?.click()" :disabled="busy">
          {{ t("skills.chooseSkillArchive") }}
        </button>
        <input
          class="field"
          v-model.trim="link"
          :placeholder="t('skills.installLinkPlaceholder')"
          :disabled="!!preview"
        />
        <button
          v-if="!preview"
          class="btn"
          :disabled="busy || !link"
          @click="inspect"
        >
          {{ t("skills.inspectLink") }}
        </button>
        <template v-else>
          <label v-for="c in preview.candidates" :key="c.id" class="item"
            ><input
              v-model="selected"
              type="checkbox"
              :value="c.id"
              :disabled="!!c.issue"
            /><span>{{ c.name }} · {{ c.issue || c.description }}</span></label
          >
          <button
            class="btn solid"
            @click="install"
            :disabled="busy || !selected.length"
          >
            {{ t("skills.installSelected", { count: selected.length }) }}
          </button>
        </template>
      </div></ElDialog
    >
  </section>
</template>
