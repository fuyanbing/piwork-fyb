<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from "vue";
import { parseSkillInstallLink } from "../../../server/lib/ai/skill-install-link";
import { useRoute } from "vue-router";
import { ElDialog, ElSwitch, ElMessage } from "element-plus";
import {
  Blocks,
  Sparkles,
  Box,
  CircleCheck,
  Upload,
  Search,
  PackagePlus,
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
const methods = ["Link", "Archive", "Marketplace"] as const;
const method = ref<(typeof methods)[number]>("Link");
const counts = computed(() => {
  const all = data.value.skills.length;
  const enabled = data.value.skills.filter((s) => s.enabled !== false).length;
  return { all, enabled, disabled: all - enabled };
});
const installing = ref(false),
  busy = ref(false),
  link = ref(""),
  preview = ref<Preview>(),
  selected = ref<string[]>([]),
  archive = ref<HTMLInputElement>();
const recognized = computed(() => parseSkillInstallLink(link.value));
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
async function upload(files = archive.value?.files) {
  if (busy.value) return;
  if (
    files?.length &&
    (files.length !== 1 || !files[0].name.toLowerCase().endsWith(".zip"))
  ) {
    ElMessage.error(t("skills.onlyZipSupported"));
    return;
  }
  if (!files?.length) return;
  const form = new FormData();
  for (const f of Array.from(files)) {
    form.append("files", f);
    form.append("paths", f.webkitRelativePath || f.name);
  }
  try {
    await change("POST", form);
  } finally {
    if (archive.value) archive.value.value = "";
  }
}
async function inspect() {
  if (busy.value || !recognized.value || preview.value) return;
  busy.value = true;
  try {
    preview.value = await request<Preview>(api + "/install", "POST", {
      action: "preview",
      installUrl: link.value,
    });
    const eligible = preview.value.candidates
      .filter((c) => !c.issue)
      .map((c) => c.id);
    selected.value = eligible.length === 1 ? eligible : [];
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
function switchMethod(key: typeof method.value) {
  if (busy.value || key === method.value) return;
  void discard();
  method.value = key;
}
onBeforeUnmount(() => {
  void discard();
});
async function discard() {
  selected.value = [];
  const token = preview.value?.token;
  preview.value = undefined;
  link.value = "";
  if (token)
    await request(api + "/install", "DELETE", { token }).catch(() => undefined);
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
  <section
    :class="admin ? 'mx-auto max-w-[960px]' : 'page max-w-[1152px] lg:pt-10!'"
  >
    <header class="toolbar">
      <h1
        class="heading flex flex-1 items-center gap-2"
        :class="!admin && 'text-3xl!'"
      >
        <Sparkles v-if="!admin" class="size-9 rounded-lg bg-muted p-2" />
        {{ t(admin ? "skills.enterpriseSkills" : "skills.skill") }}
      </h1>
      <button v-if="admin" class="btn solid" @click="installing = true">
        <PackagePlus />{{ t("skills.installSkill") }}
      </button>
      <label v-if="!admin" class="field flex max-w-md items-center gap-2"
        ><Search :size="16" /><input
          v-model="query"
          class="w-full outline-none"
          :placeholder="t('skills.searchSkillsFeaturesOrSources')"
      /></label>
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
    <nav class="toolbar mt-9 mb-5 border-b pb-4">
      <template v-if="admin">
        <button
          v-for="(count, key) in counts"
          :key="key"
          class="relative mr-3 flex items-center gap-2 py-2 text-[15px] leading-5"
          :class="enabled === key ? 'font-medium' : 'text-muted-foreground'"
          :aria-pressed="enabled === key"
          @click="enabled = key"
        >
          {{ t(key === "enabled" ? "common.enabled" : "skills." + key)
          }}<span class="rounded-full bg-muted px-2 py-0.5 text-xs">{{
            count
          }}</span
          ><i
            v-if="enabled === key"
            class="absolute inset-x-0 -bottom-[17px] h-0.5 rounded-full bg-primary"
          /></button
      ></template>
      <template v-else>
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
      </template>
      <label
        v-if="admin"
        class="field ml-auto flex max-w-[280px] items-center gap-2"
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
      <div v-if="admin" class="panel overflow-x-auto!">
        <table
          class="data min-w-[760px]"
          :aria-label="t('skills.enterpriseSkillList')"
        >
          <thead>
            <tr>
              <th
                v-for="key in [
                  'skills.skill',
                  'skills.version',
                  'skills.source',
                  'common.status',
                  'common.actions',
                ]"
                :key="key"
              >
                {{ t(key) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in list" :key="s.name">
              <td>
                <button
                  class="flex max-w-sm items-center gap-3 text-left"
                  @click="browse(s)"
                >
                  <Blocks :size="20" /><span class="min-w-0"
                    ><strong class="block truncate">{{
                      s.displayName || s.name
                    }}</strong
                    ><span class="muted block truncate">{{
                      s.description
                    }}</span></span
                  >
                </button>
              </td>
              <td>{{ s.version || "—" }}</td>
              <td>{{ s.source }}</td>
              <td>
                <ElSwitch
                  :aria-label="s.displayName || s.name"
                  :model-value="s.enabled !== false"
                  :disabled="busy"
                  @change="
                    (enabled) => change('PATCH', { name: s.name, enabled })
                  "
                />
              </td>
              <td>
                <button
                  v-if="s.source !== 'pi-package'"
                  class="icon"
                  :disabled="busy"
                  :title="t('skills.uninstallSkill')"
                  @click="remove(s)"
                >
                  <Trash2 />
                </button>
              </td>
            </tr>
            <tr v-if="!list.length">
              <td colspan="5" class="text-center py-12!">
                <p>
                  {{
                    t(
                      query || enabled !== "all"
                        ? "skills.noMatchingSkills"
                        : "skills.noEnterpriseSkillsYet",
                    )
                  }}
                </p>
                <p class="muted mt-2">
                  {{
                    t(
                      query || enabled !== "all"
                        ? "skills.tryAnotherSearchTerm"
                        : "skills.installViaArchiveOrLinkHint",
                    )
                  }}
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
            <button
              v-if="!installed(s) && session.profile?.role === 'admin'"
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
      <p class="muted panel py-20 text-center" v-if="!admin && !list.length">
        <Box class="mx-auto mb-4 size-12 rounded-xl bg-muted p-3" />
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
      width="896"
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
      class="skill-installer"
      width="672"
      :close-on-click-modal="!busy"
      :show-close="!busy"
      :close-on-press-escape="!busy"
      :title="t('skills.installSkill')"
      @closed="
        method = 'Link';
        discard();
      "
    >
      <p class="dialog-description">
        {{ t("skills.installDialogDescription") }}
      </p>
      <div
        class="mb-5 flex w-fit max-w-full shrink-0 gap-1 rounded-full border bg-card p-1"
        role="tablist"
        :aria-label="t('skills.installMethodTabs')"
      >
        <button
          v-for="key in methods"
          :key="key"
          class="min-h-8 rounded-full px-2 sm:px-4 text-sm font-medium transition-colors"
          role="tab"
          :aria-selected="method === key"
          :class="
            method === key
              ? 'bg-foreground text-background'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          "
          :disabled="busy"
          @click="switchMethod(key)"
        >
          {{ t("skills.installTab" + key) }}
        </button>
      </div>
      <p
        v-if="method === 'Marketplace'"
        class="muted rounded-xl border border-dashed py-12 text-center overflow-y-auto"
      >
        {{ t("skills.marketplaceComingSoon") }}
      </p>
      <section v-else class="grid gap-3 overflow-y-auto">
        <div>
          <h3 class="font-medium">
            {{ t("skills.installFrom" + method + "Title") }}
          </h3>
          <p
            class="text-muted-foreground"
            :class="
              method === 'Link'
                ? 'mt-3 text-sm leading-5'
                : 'mt-1 text-[13px] leading-5'
            "
          >
            {{ t("skills.installFrom" + method + "Description") }}
          </p>
        </div>
        <template v-if="method === 'Archive'">
          <input
            type="file"
            hidden
            ref="archive"
            accept=".zip"
            @change="upload()"
          />
          <button
            class="rounded-xl border border-dashed p-10 hover:bg-muted"
            @click="archive?.click()"
            :disabled="busy"
            @dragover.prevent
            @drop.prevent="upload($event.dataTransfer?.files)"
          >
            <Upload class="mx-auto mb-3" />{{ t("skills.dropOrClickArchive")
            }}<span class="muted mt-2 block">{{
              t("skills.supportsZipUpTo15Mb")
            }}</span>
          </button></template
        >
        <template v-else>
          <form class="flex gap-2" @submit.prevent="inspect">
            <input
              class="field min-w-0 flex-1"
              v-model.trim="link"
              inputmode="url"
              :aria-label="t('skills.installFromLinkTitle')"
              :placeholder="t('skills.installLinkPlaceholder')"
              :disabled="busy || !!preview"
              required
            />
            <button
              v-if="!preview"
              class="btn solid"
              :disabled="busy || !recognized"
            >
              {{ t(busy ? "skills.inspecting" : "skills.inspectLink") }}
            </button>
            <button v-else class="btn" type="button" @click="discard">
              {{ t("common.cancel") }}
            </button>
          </form>
          <p
            class="flex items-center gap-1.5 text-xs text-muted-foreground"
            aria-live="polite"
          >
            <CircleCheck v-if="recognized" :size="14" />
            {{
              recognized
                ? t("skills.linkRecognized", {
                    type: t(
                      recognized.kind === "github-repo"
                        ? "skills.linkTypeGithubRepo"
                        : "skills.linkTypeZip",
                    ),
                  })
                : t(
                    link
                      ? "skills.linkTypeUnrecognized"
                      : "skills.installLinkHint",
                  )
            }}
          </p>
          <template v-if="preview">
            <label v-for="c in preview.candidates" :key="c.id" class="item"
              ><input
                v-model="selected"
                type="checkbox"
                :value="c.id"
                :disabled="!!c.issue"
              /><span
                >{{ c.name }} · {{ c.issue || c.description }}</span
              ></label
            >
            <button
              class="btn solid"
              @click="install"
              :disabled="busy || !selected.length"
            >
              {{ t("skills.installSelected", { count: selected.length }) }}
            </button>
          </template>
        </template>
      </section></ElDialog
    >
  </section>
</template>
