<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import { Eye, Pencil, Copy } from "lucide-vue-next";
import { t, date } from "../i18n";
import { copy, request, useResource } from "../composables/actions";
import { markdown } from "../composables/markdown";
import State from "./State.vue";
const props = defineProps<{ id: string; readonly?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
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
const { data: suggestions } = useResource<Suggestion[]>(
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
  editing = ref(false),
  busy = ref(false),
  draft = ref("");
const current = computed(() => versions.value[index.value]);
watch(
  current,
  (doc) => {
    editing.value = false;
    draft.value = doc?.content ?? "";
  },
  { immediate: true },
);
async function save() {
  const doc = current.value;
  if (props.readonly || busy.value || !doc || index.value !== 0) return;
  busy.value = true;
  try {
    await request(url(), "POST", {
      title: doc.title,
      kind: doc.kind,
      content: draft.value,
      isManualEdit: true,
    });
    doc.content = draft.value;
    editing.value = false;
    ElMessage.success(t("documents.saved"));
    emit("saved");
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <State :loading="loading" :error="error" @retry="load">
    <template v-if="current">
      <div class="toolbar mb-4">
        <select
          v-if="versions.length > 1"
          class="field max-w-xs"
          v-model="index"
          :disabled="busy || editing || draft !== current.content"
        >
          <option v-for="(doc, i) in versions" :value="i" :key="doc.createdAt">
            {{ date(doc.createdAt) }} · {{ versions.length - i }} /
            {{ versions.length }}
          </option>
        </select>
        <small v-else class="muted">{{ date(current.createdAt) }}</small>
        <button
          class="icon"
          v-if="current.kind !== 'image'"
          :title="t('artifactActions.copyToClipboard')"
          @click="copy(draft)"
        >
          <Copy />
        </button>
        <button
          v-if="!readonly && !index && current.kind !== 'image'"
          class="btn ml-auto"
          :disabled="busy"
          @click="editing = !editing"
        >
          <Eye v-if="editing" /><Pencil v-else />{{
            t(editing ? "chat.previewTextContent" : "chat.edit")
          }}
        </button>
        <button
          class="btn solid"
          v-if="
            !readonly &&
            !index &&
            current.kind !== 'image' &&
            draft !== current.content
          "
          @click="save"
          :disabled="busy"
        >
          {{ t(busy ? "documents.saving" : "documents.save") }}
        </button>
      </div>
      <textarea
        v-if="editing"
        class="field h-[52vh] font-mono"
        v-model="draft"
        :disabled="busy"
        :aria-label="t('documents.content')"
      />
      <img
        v-else-if="current.kind === 'image'"
        class="mx-auto max-h-[60vh]"
        :alt="current.title"
        :src="
          'data:image/png;base64,' +
          draft.replace(/^data:image\/[^;]+;base64,/, '')
        "
      />
      <div
        v-else-if="current.kind === 'text'"
        class="prose dark:prose-invert max-h-[55vh] max-w-none overflow-auto break-words"
        v-html="markdown(draft)"
      />
      <pre v-else class="max-h-[55vh] overflow-auto">{{ draft }}</pre>
      <details v-if="current.kind === 'text' && changes.length" class="mt-4">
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
    </template></State
  >
</template>
