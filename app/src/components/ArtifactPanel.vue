<script setup lang="ts">
import { defineAsyncComponent } from "vue";
import { X, Download } from "lucide-vue-next";
import { t } from "../i18n";
import type { Artifact } from "../api/artifacts";
import { markdown } from "../composables/markdown";
import DocumentEditor from "./DocumentEditor.vue";
const SheetEditor = defineAsyncComponent(
  () => import("./editors/SheetEditor.vue"),
);
const PythonEditor = defineAsyncComponent(
  () => import("./editors/PythonEditor.vue"),
);
defineProps<{ doc: Artifact; readonly: boolean; busy: boolean }>();
defineEmits<{ close: []; ask: [string] }>();
</script>
<template>
  <aside
    class="flex w-[48%] min-w-0 shrink-0 flex-col border-l bg-card max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:w-full"
  >
    <header class="panel-title h-14">
      <button class="icon" :title="t('common.close')" @click="$emit('close')">
        <X />
      </button>
      <strong class="flex-1 truncate">{{ doc.title }}</strong>
      <span v-if="doc.streaming" class="muted">{{
        t("artifact.generating")
      }}</span>
      <a
        v-else
        class="icon"
        :title="t('documents.download')"
        :href="'/api/library/' + encodeURIComponent(doc.id)"
        download
        ><Download
      /></a>
    </header>
    <div class="overflow-auto p-6">
      <DocumentEditor
        v-if="!doc.streaming"
        :key="doc.id"
        :id="doc.id"
        :revision="doc.revision"
        :suggestion-revision="doc.suggestionRevision"
        :readonly="readonly"
        :chat="true"
        :disabled="busy"
        @ask="$emit('ask', $event)"
      />
      <template v-else>
        <div
          v-if="doc.kind === 'text'"
          class="prose dark:prose-invert break-words"
          v-html="markdown(doc.content)"
        />
        <img
          v-else-if="doc.kind === 'image' && doc.content"
          class="max-w-full"
          :alt="doc.title"
          :src="
            'data:image/png;base64,' +
            doc.content.replace(/^data:image\/[^;]+;base64,/, '')
          "
        />
        <SheetEditor
          v-else-if="doc.kind === 'sheet'"
          :model-value="doc.content"
          readonly
        />
        <PythonEditor
          v-else-if="doc.kind === 'code'"
          :model-value="doc.content"
          readonly
        />
        <pre v-else class="whitespace-pre-wrap">{{ doc.content }}</pre>
      </template>
    </div>
  </aside>
</template>
