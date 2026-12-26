<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  Folder,
  Ellipsis,
  FolderPlus,
  FileText,
  Upload,
  Search,
  List,
  Grid2x2,
  Download,
  PenLine,
  FolderInput,
  ChevronRight,
  Plus,
} from "lucide-vue-next";
import { ElDialog, ElPopover } from "element-plus";
import { t, date } from "../i18n";
import { fileIcon, type LibraryFile } from "../types/library";
import { inputName, useResource, request } from "../composables/actions";
import DocumentEditor from "../components/DocumentEditor.vue";
import { useUploadLimit } from "../composables/uploadLimit";
import State from "../components/State.vue";
import { createId } from "../api/client";
const route = useRoute(),
  router = useRouter();
const { data, loading, error, load } = useResource<LibraryFile[]>(
  () => "/api/library",
  [],
);
const parent = computed(() =>
  typeof route.query.folder === "string" ? route.query.folder : null,
);
const query = ref(""),
  kind = ref("all"),
  grid = ref(localStorage.getItem("document-view") !== "list");
const moving = ref<LibraryFile>(),
  destination = ref<string | null>(null),
  preview = ref<LibraryFile>(),
  text = ref(""),
  pdf = ref(""),
  progress = ref("");
const menu = ref(false),
  note = ref(false),
  type = ref("text"),
  name = ref(""),
  content = ref(""),
  busy = ref(false),
  input = ref<HTMLInputElement>();
const folders = computed(() => data.value.filter((f) => f.kind === "folder"));
const trail = computed(() => {
  const list: LibraryFile[] = [];
  let id = parent.value;
  while (id) {
    const item = folders.value.find((f) => f.id === id);
    if (!item || list.includes(item)) break;
    list.unshift(item);
    id = item.parentId;
  }
  return list;
});
const categories = [
  "all",
  "folders",
  "documents",
  "images",
  "spreadsheets",
  "presentations",
  "aiGenerated",
];
function category(f: LibraryFile) {
  if (f.kind === "folder") return "folders";
  if (f.contentType?.startsWith("image/")) return "images";
  if (/\.(csv|xlsx?|ods)$/i.test(f.name)) return "spreadsheets";
  return /\.(pptx?|odp)$/i.test(f.name) ? "presentations" : "documents";
}
const files = computed(() =>
  data.value.filter(
    (f) =>
      (query.value
        ? f.name.toLowerCase().includes(query.value.toLowerCase())
        : f.parentId === parent.value) &&
      (kind.value === "all" ||
        category(f) === kind.value ||
        (kind.value === "aiGenerated" && f.source === "ai")),
  ),
);
function openFolder(id?: string) {
  query.value = "";
  kind.value = "all";
  router.push({ path: "/documents", query: id ? { folder: id } : {} });
}
async function open(f: LibraryFile) {
  if (f.kind === "folder") {
    openFolder(f.id);
    return;
  }
  preview.value = f;
  if (f.documentId) return;
  if (
    f.contentType === "application/pdf" ||
    f.contentType?.startsWith("text/") ||
    /\.(md|json|txt|csv)$/i.test(f.name)
  ) {
    const r = await fetch("/api/library/" + f.id);
    if (!r.ok) throw new Error(t("documents.loadFailed"));
    if (f.contentType === "application/pdf") {
      const blob = await r.blob();
      if (preview.value?.id === f.id)
        pdf.value = URL.createObjectURL(
          new Blob([blob], { type: "application/pdf" }),
        );
    } else {
      const value = await (await r.blob()).slice(0, 500000).text();
      if (preview.value?.id === f.id) text.value = value;
    }
  }
}
watch(preview, (_, __, cleanup) => {
  cleanup(() => {
    if (pdf.value) URL.revokeObjectURL(pdf.value);
    pdf.value = "";
    text.value = "";
  });
});
async function rename(file?: LibraryFile) {
  const name = await inputName(
    t(file ? "documents.rename" : "documents.newFolder"),
    file?.name,
    180,
  );
  if (!name) return;
  if (file) await request("/api/library/" + file.id, "PATCH", { name });
  else await request("/api/library", "POST", { name, parentId: parent.value });
  await load();
}
async function move() {
  if (!moving.value) return;
  await request("/api/library/" + moving.value.id, "PATCH", {
    parentId: destination.value,
  });
  moving.value = undefined;
  await load();
}
async function save() {
  busy.value = true;
  try {
    const id = createId(),
      folder = parent.value;
    await request("/api/document?id=" + id, "POST", {
      kind: type.value,
      title: name.value,
      content: content.value,
    });
    name.value = "";
    content.value = "";
    note.value = false;
    try {
      if (folder)
        await request("/api/library/" + id, "PATCH", { parentId: folder });
    } finally {
      await load();
      preview.value = data.value.find((item) => item.documentId === id);
    }
  } finally {
    busy.value = false;
  }
}
const { maxSize, withinLimit } = useUploadLimit();
async function upload(files: File[]) {
  if (!withinLimit(files)) return;
  if (busy.value) return;
  busy.value = true;
  const folder = parent.value;
  try {
    for (const [i, file] of files.entries()) {
      progress.value = i + 1 + " / " + files.length + " · " + file.name;
      const form = new FormData();
      form.append("file", file);
      form.append("library", "true");
      if (folder) form.append("parentId", folder);
      await request("/api/files/upload", "POST", form);
    }
  } finally {
    busy.value = false;
    progress.value = "";
    if (input.value) input.value.value = "";
    await load();
  }
}
function view() {
  grid.value = !grid.value;
  localStorage.setItem("document-view", grid.value ? "grid" : "list");
}
</script>
<template>
  <section
    class="page min-h-full max-w-[1180px]! lg:px-12! lg:pt-8!"
    @dragover.prevent
    @drop.prevent="upload(Array.from($event.dataTransfer?.files || []))"
  >
    <header class="toolbar mb-8 items-start!">
      <div class="mr-auto">
        <h1 class="heading text-[32px]! leading-10!">
          {{ t("documents.title") }}
        </h1>
        <p class="muted mt-2">{{ t("documents.description") }}</p>
      </div>
      <button
        class="icon"
        :class="grid && 'bg-muted'"
        :title="t('documents.gridView')"
        @click="!grid && view()"
      >
        <Grid2x2 />
      </button>
      <button
        class="icon"
        :class="!grid && 'bg-muted'"
        :title="t('documents.listView')"
        @click="grid && view()"
      >
        <List />
      </button>
      <label class="field flex max-w-60 items-center gap-2 rounded-full!"
        ><Search :size="16" /><input
          class="w-full outline-none"
          :placeholder="t('documents.searchPlaceholder')"
          v-model.trim="query"
      /></label>
      <input
        ref="input"
        type="file"
        multiple
        hidden
        @change="upload(Array.from(input?.files || []))"
      />
      <ElPopover
        v-model:visible="menu"
        trigger="click"
        placement="bottom-end"
        :width="190"
      >
        <template #reference
          ><button
            class="btn solid min-h-10! rounded-full! px-5!"
            :disabled="busy"
          >
            {{ t("documents.new") }}<Plus /></button
        ></template>
        <button
          class="item w-full"
          @click="
            menu = false;
            input?.click();
          "
        >
          <Upload />{{ t("documents.upload") }}
        </button>
        <button
          class="item w-full"
          @click="
            menu = false;
            rename();
          "
        >
          <FolderPlus />{{ t("documents.newFolder") }}
        </button>
        <button
          class="item w-full"
          @click="
            menu = false;
            note = true;
          "
        >
          <FileText />{{ t("documents.newNote") }}
        </button>
      </ElPopover>
    </header>
    <nav class="toolbar mb-9 gap-3">
      <button
        v-for="key in categories"
        :key="key"
        class="rounded-full px-4 py-2 text-muted-foreground"
        :class="kind === key ? 'bg-muted font-semibold' : 'hover:bg-muted'"
        @click="kind = key"
      >
        {{ t("documents." + key) }}
      </button>
    </nav>
    <div class="toolbar mb-4 text-lg font-semibold">
      <button @click="openFolder()">
        {{
          t(parent ? "documents.myFiles" : "documents.recent")
        }}</button><template v-for="item in trail" :key="item.id"
        ><ChevronRight :size="15" /><button @click="openFolder(item.id)">
          {{ item.name }}
        </button></template
      >
    </div>
    <p class="muted" v-if="progress">{{ progress }}</p>
    <State :loading="loading" :error="error" @retry="load">
      <div
        :class="
          grid
            ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
            : 'panel'
        "
      >
        <article
          v-for="f in files"
          :key="f.id"
          :class="grid ? 'panel flex flex-col p-3' : 'row'"
          class="group relative"
        >
          <button
            class="flex min-w-0 flex-1 items-center gap-3"
            :class="grid && 'w-full flex-col items-stretch!'"
            @click="open(f)"
          >
            <div
              class="grid shrink-0 place-items-center rounded-xl bg-muted relative"
              :class="grid ? 'h-36' : 'size-10'"
            >
              <small
                v-if="grid && f.source === 'ai'"
                class="absolute right-2 top-2 rounded-full bg-card px-2 py-1 text-xs text-blue-500"
                >{{ t("documents.aiGenerated") }}</small
              >
              <Folder
                v-if="f.kind === 'folder'"
                class="text-[#699ee8]"
                fill="#a4ccff"
                :size="grid ? 52 : 24"
              />
              <img
                v-else-if="category(f) === 'images'"
                loading="lazy"
                class="size-full max-h-32 rounded-lg object-contain"
                :src="'/api/library/' + f.id + '?preview=1'"
                :alt="f.name"
              />
              <img
                v-else-if="fileIcon(f.name)"
                class="max-h-full"
                :width="grid ? 46 : 24"
                :src="fileIcon(f.name)"
                alt=""
              /><FileText v-else :size="grid ? 40 : 20" class="text-blue-500" />
            </div>
            <div class="min-w-0 text-left" :class="grid && 'pr-7'">
              <p class="truncate font-medium">{{ f.name }}</p>
              <small class="text-muted-foreground"
                >{{ date(f.updatedAt) }}
                {{
                  f.size !== null
                    ? " · " + Math.ceil(f.size / 1024) + " KB"
                    : ""
                }}</small
              >
            </div>
          </button>
          <ElPopover placement="bottom-end" trigger="click" :show-arrow="false">
            <template #reference
              ><button
                class="icon md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                :class="grid && 'absolute bottom-5 right-2'"
                :aria-label="t('documents.itemActions', { name: f.name })"
              >
                <Ellipsis /></button
            ></template>
            <button
              class="item"
              @click="rename(f)"
              :title="t('documents.rename')"
            >
              <PenLine />{{ t("documents.rename") }}
            </button>
            <template v-if="f.kind === 'file'">
              <button
                class="item"
                @click="
                  moving = f;
                  destination = f.parentId;
                "
                :title="t('documents.move')"
              >
                <FolderInput />{{ t("documents.move") }}
              </button>
              <a
                class="item"
                :href="'/api/library/' + f.id"
                :title="t('documents.download')"
                download
                ><Download />{{ t("documents.download") }}</a
              >
            </template>
          </ElPopover>
        </article>
      </div>
      <div class="muted py-24 text-center" v-if="!files.length">
        <Folder class="mx-auto mb-4" :size="36" />{{
          t(query ? "documents.noMatches" : "documents.empty")
        }}
        <p class="mt-2">{{ t("documents.dropHint") }}</p>
      </div>
      <p class="muted text-xs mt-2">
        {{
          maxSize.maxFileSizeMB
            ? t("documents.limits", { maxMB: maxSize.maxFileSizeMB })
            : t("documents.limitsUnavailable")
        }}
      </p>
    </State>
    <ElDialog
      :model-value="!!moving"
      @close="moving = undefined"
      :title="t('documents.move')"
      ><select class="field" v-model="destination">
        <option :value="null">{{ t("documents.root") }}</option>
        <option v-for="f in folders" :key="f.id" :value="f.id">
          {{ f.name }}
        </option></select
      ><template #footer
        ><button class="btn solid" @click="move">
          {{ t("documents.move") }}
        </button></template
      ></ElDialog
    >
    <ElDialog
      :model-value="!!preview"
      @close="preview = undefined"
      :title="preview?.name"
      width="min(1000px,94vw)"
      top="6vh"
    >
      <template v-if="preview"
        ><DocumentEditor
          v-if="preview.documentId"
          :id="preview.documentId"
          @saved="load"
        /><img
          v-else-if="category(preview) === 'images'"
          :src="'/api/library/' + preview.id + '?preview=1'"
          :alt="preview.name"
          class="mx-auto max-h-[64vh]"
        /><object
          v-if="pdf"
          type="application/pdf"
          :data="pdf"
          class="h-[60vh] w-full"
        />
        <pre
          v-if="text"
          class="max-h-[55vh] overflow-auto whitespace-pre-wrap"
          >{{ text }}</pre>
        <a class="btn mt-3" :href="'/api/library/' + preview.id" download
          ><Download />{{ t("documents.download") }}</a
        ></template
      ></ElDialog
    >
    <ElDialog v-model="note" :title="t('documents.newNote')"
      ><form class="grid gap-4" @submit.prevent="save">
        <input
          class="field"
          v-model.trim="name"
          required
          :placeholder="t('documents.name')"
        /><select class="field" v-model="type" :aria-label="t('editor.kind')">
          <option value="text">{{ t("editor.text") }}</option>
          <option value="sheet">{{ t("editor.sheet") }}</option>
          <option value="code">{{ t("editor.python") }}</option></select
        ><textarea
          class="field"
          rows="10"
          v-model="content"
          :placeholder="t('documents.content')"
        /><button class="btn solid" :disabled="busy">
          {{ t("documents.save") }}
        </button>
      </form></ElDialog
    >
  </section>
</template>
