<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onBeforeUnmount,
  defineAsyncComponent,
} from "vue";
import { ElMessage } from "element-plus";
import {
  Eye,
  Pencil,
  Copy,
  ChevronLeft,
  ChevronRight,
  Diff,
} from "lucide-vue-next";
import { t, date } from "../i18n";
import { copy, report, request, useResource } from "../composables/actions";
import { ApiError } from "../api/client";
import { markdown } from "../composables/markdown";
import { diffWordsWithSpace } from "diff";

import State from "./State.vue";
const RichEditor = defineAsyncComponent(
  () => import("./editors/RichEditor.vue"),
);
const SheetEditor = defineAsyncComponent(
  () => import("./editors/SheetEditor.vue"),
);
const PythonEditor = defineAsyncComponent(
  () => import("./editors/PythonEditor.vue"),
);
const props = defineProps<{
  id: string;
  readonly?: boolean;
  chat?: boolean;
  disabled?: boolean;
  revision?: number;
  suggestionRevision?: number;
}>();
const emit = defineEmits<{ saved: []; ask: [string] }>();
type Version = {
  kind: "text" | "sheet" | "code" | "image";
  title: string;
  createdAt: string;
  content: string | null;
};
const url = () => "/api/document?id=" + encodeURIComponent(props.id);
const { data, loading, error, load } = useResource<Version[]>(url, []);
const versions = computed(() =>
  [...data.value].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  ),
);
type Suggestion = {
  id: string;
  description: string;
  originalText: string;
  suggestedText: string;
  documentCreatedAt: string;
  isResolved: boolean;
};
const { data: suggestions, load: loadSuggestions } = useResource<Suggestion[]>(
  () => "/api/suggestions?documentId=" + encodeURIComponent(props.id),
  [],
);
const changes = computed(() =>
  suggestions.value.filter(
    (s) =>
      !s.isResolved &&
      s.documentCreatedAt === current.value?.createdAt &&
      s.originalText &&
      draft.value.includes(s.originalText),
  ),
);
function apply(s: Suggestion) {
  draft.value = draft.value.replace(s.originalText, () => s.suggestedText);
  editing.value = true;
}

const index = ref(0),
  editing = ref(true),
  busy = ref(false),
  draft = ref(""),
  compare = ref(false),
  executionError = ref("");
const notes = ref<HTMLDetailsElement>();
function highlight(i: number) {
  if (notes.value) {
    notes.value.open = true;
    notes.value
      .querySelectorAll(".panel")
      [i]?.scrollIntoView({ block: "nearest" });
  }
}
const current = computed(() => versions.value[index.value]);
const previous = computed(() => versions.value[index.value + 1]);
const dirty = computed(() => draft.value !== (current.value?.content ?? ""));
const locked = computed(() => !!props.readonly || index.value !== 0);
const prompts = computed(() => {
  switch (current.value?.kind) {
    case "text":
      return ["addFinalPolish", "requestSuggestions"];
    case "sheet":
      return ["formatAndCleanData", "analyzeAndVisualizeData"];
    case "code":
      return [
        "addComments",
        "addLogs",
        ...(executionError.value ? ["fixError"] : []),
      ];
    default:
      return [];
  }
});
const diff = computed(() =>
  diffWordsWithSpace(previous.value?.content ?? "", draft.value, {
    timeout: 500,
  }),
);
watch(
  current,
  (doc) => {
    compare.value = false;
    editing.value = true;
    executionError.value = "";
    draft.value = doc?.content ?? "";
  },
  { immediate: true },
);
let timer: ReturnType<typeof setTimeout> | undefined;
let closing = false;
const conflict = ref(false);
function reload() {
  clearTimeout(timer);
  draft.value = current.value?.content ?? "";
  conflict.value = false;
  index.value = 0;
  void load();
}
watch(
  () => props.suggestionRevision,
  () => void loadSuggestions(),
);
watch(
  () => props.revision,
  () => {
    if (dirty.value || busy.value) {
      clearTimeout(timer);
      conflict.value = true;
    } else reload();
  },
);
async function copyDocument() {
  if (current.value?.kind === "image") {
    try {
      const response = await fetch(
        "data:image/png;base64," +
          draft.value.replace(/^data:image\/[^;]+;base64,/, ""),
      );
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": await response.blob() }),
      ]);
      ElMessage.success(t("artifactActions.imageCopied"));
    } catch {
      ElMessage.error(t("chat.copyFailed"));
    }
    return;
  }
  if (current.value?.kind === "sheet") {
    const { parse, unparse } = await import("papaparse");
    const values = parse<string[]>(draft.value, { delimiter: "," }).data;
    return copy(
      unparse(values.filter((row) => row.some((cell) => cell.trim()))),
    );
  }
  return copy(draft.value);
}

function schedule() {
  clearTimeout(timer);
  if (!locked.value && dirty.value && !conflict.value)
    timer = setTimeout(() => save(true).catch(report), 1800);
}
watch(draft, schedule);
onBeforeUnmount(() => {
  closing = true;
  clearTimeout(timer);
  if (dirty.value && !busy.value) void save(true).catch(report);
});
async function save(quiet = false) {
  const doc = current.value;
  if (conflict.value || locked.value || busy.value || !doc || !dirty.value)
    return;
  clearTimeout(timer);
  const content = draft.value;
  busy.value = true;
  try {
    await request(url(), "POST", {
      title: doc.title,
      kind: doc.kind,
      content,
      isManualEdit: true,
      baseCreatedAt: doc.createdAt,
    });
    doc.content = content;
    if (!quiet) ElMessage.success(t("documents.saved"));
    emit("saved");
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 409) throw err;
    conflict.value = true;
    if (closing) ElMessage.error(t("editor.stale"));
  } finally {
    busy.value = false;
    if (draft.value !== content && dirty.value) {
      if (closing) void save(true).catch(report);
      else schedule();
    }
  }
}
</script>
<template>
  <State :loading="loading" :error="error" @retry="load">
    <section
      v-if="current"
      class="min-w-0"
      @keydown.ctrl.s.prevent="save()"
      @keydown.meta.s.prevent="save()"
    >
      <div v-if="conflict" class="panel p-4 mb-3" role="alert">
        <p class="mb-3">{{ t("editor.conflict") }}</p>
        <div class="toolbar">
          <button class="btn" @click="copyDocument">
            {{ t("artifactActions.copyToClipboard") }}
          </button>
          <button class="btn solid" :disabled="busy" @click="reload">
            {{ t("editor.latest") }}
          </button>
        </div>
      </div>
      <div class="toolbar mb-4">
        <template v-if="versions.length > 1">
          <button
            class="icon"
            :title="t('artifactActions.viewPreviousVersion')"
            :disabled="busy || dirty || !previous"
            @click="index++"
          >
            <ChevronLeft />
          </button>
          <select
            v-model="index"
            class="field max-w-52"
            :disabled="busy || dirty"
          >
            <option
              v-for="(doc, i) in versions"
              :value="i"
              :key="doc.createdAt"
            >
              {{ date(doc.createdAt) }} · {{ versions.length - i }} /
              {{ versions.length }}
            </option>
          </select>
          <button
            class="icon"
            :title="t('artifactActions.viewNextVersion')"
            :disabled="busy || dirty || !index"
            @click="index--"
          >
            <ChevronRight />
          </button>
          <button
            class="icon"
            v-if="previous && current.kind !== 'image'"
            :aria-pressed="compare"
            :title="t('artifactActions.viewChanges')"
            @click="compare = !compare"
          >
            <Diff />
          </button>
        </template>
        <small v-else class="muted">{{ date(current.createdAt) }}</small>
        <button
          class="icon"
          :title="
            t(
              'artifactActions.' +
                (current.kind === 'image'
                  ? 'copyImageToClipboard'
                  : current.kind === 'sheet'
                    ? 'copyAsCsv'
                    : current.kind === 'code'
                      ? 'copyCodeToClipboard'
                      : 'copyToClipboard'),
            )
          "
          @click="copyDocument"
        >
          <Copy />
        </button>
        <button
          v-if="!locked && !compare && current.kind === 'text'"
          class="btn ml-auto"
          @click="editing = !editing"
        >
          <Eye v-if="editing" /><Pencil v-else />{{
            t(editing ? "chat.previewTextContent" : "chat.edit")
          }}
        </button>
        <button
          class="btn solid"
          v-if="!locked && dirty && !conflict"
          @click="save()"
          :disabled="busy"
        >
          {{ t(busy ? "documents.saving" : "documents.save") }}
        </button>
      </div>
      <div
        v-if="compare"
        class="whitespace-pre-wrap break-words max-h-[55vh] overflow-auto"
      >
        <template v-if="diff"
          ><span
            v-for="(piece, i) in diff"
            :key="i"
            :class="{
              'bg-green-500/20': piece.added,
              'bg-red-500/20 line-through': piece.removed,
            }"
            >{{ piece.value }}</span
          ></template
        ><template v-else
          ><del>{{ previous?.content }}</del>
          <hr />
          <ins>{{ draft }}</ins></template
        >
      </div>
      <img
        v-else-if="current.kind === 'image'"
        class="mx-auto max-h-[60vh]"
        :alt="current.title"
        :src="
          'data:image/png;base64,' +
          draft.replace(/^data:image\/[^;]+;base64,/, '')
        "
      />
      <SheetEditor
        v-else-if="current.kind === 'sheet'"
        :key="index"
        v-model="draft"
        :readonly="locked"
      />
      <PythonEditor
        v-else-if="current.kind === 'code'"
        :key="index"
        v-model="draft"
        :readonly="locked"
        @error="executionError = $event"
      />
      <RichEditor
        v-else-if="editing && !locked"
        v-model="draft"
        :highlights="changes.map((s) => s.originalText)"
        @suggestion="highlight"
      />
      <div
        v-else
        class="prose dark:prose-invert max-h-[55vh] max-w-none overflow-auto break-words"
        v-html="markdown(draft)"
      />
      <div v-if="chat && !locked && !compare" class="toolbar mt-4">
        <button
          class="btn"
          v-for="key in prompts"
          :key="key"
          :disabled="disabled || busy || dirty || conflict"
          @click="
            emit(
              'ask',
              t('editor.' + key) +
                (key === 'fixError' ? '\n' + executionError : ''),
            )
          "
        >
          {{ t("artifactActions." + key) }}
        </button>
      </div>
      <details
        ref="notes"
        v-if="current.kind === 'text' && changes.length"
        class="mt-4"
      >
        <summary>{{ t("common.suggestion") }} ({{ changes.length }})</summary>
        <div v-for="s in changes" :key="s.id" class="panel mt-3 p-3">
          <p class="muted">{{ s.description }}</p>
          <del>{{ s.originalText }}</del>
          <p>{{ s.suggestedText }}</p>
          <button
            v-if="!readonly && !index"
            class="btn mt-2"
            :disabled="busy"
            @click="apply(s)"
          >
            {{ t("chat.edit") }}
          </button>
        </div>
      </details>
    </section></State
  >
</template>
