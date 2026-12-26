<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import { Copy, Download } from "lucide-vue-next";
import { unparse } from "papaparse";
import { copy } from "../composables/actions";
import { markdown } from "../composables/markdown";
import { t } from "../i18n";

const props = defineProps<{ text?: string }>();
const root = ref<HTMLElement>();
const html = computed(() => markdown(props.text, true));
const tables = shallowRef<{ header: HTMLElement; table: HTMLTableElement }[]>(
  [],
);

// A streamed response can replace the entire sanitized fragment between chunks.
watch(
  [root, html],
  ([container]) => {
    const next = [];
    for (const table of container?.querySelectorAll<HTMLTableElement>(
      ".markdown-table > table",
    ) ?? []) {
      const header = table.parentElement?.previousElementSibling;
      if (header instanceof HTMLElement && header.matches(".table-actions")) {
        next.push({ header, table });
      }
    }
    tables.value = next;
  },
  { flush: "post" },
);

function serialize(table: HTMLTableElement, delimiter: string) {
  const rows = Array.from(table.rows, (row) =>
    Array.from(row.cells, (cell) => cell.innerText.trim()),
  );
  return unparse(rows, { delimiter, escapeFormulae: true });
}
function download(table: HTMLTableElement) {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", serialize(table, ",")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "table.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>

<template>
  <div
    class="prose prose-sm dark:prose-invert my-3 max-w-none text-[15px] leading-6 text-foreground [overflow-wrap:anywhere] prose-a:text-link prose-pre:overflow-x-auto"
  >
    <div ref="root" v-html="html" />
    <Teleport
      v-for="({ header, table }, index) in tables"
      :key="index"
      :to="header"
    >
      <button
        type="button"
        class="icon size-7!"
        :title="t('chat.copyTable')"
        :aria-label="t('chat.copyTable')"
        @click="copy(serialize(table, '\t'))"
      >
        <Copy class="size-3.5!" />
      </button>
      <button
        type="button"
        class="icon size-7!"
        :title="t('chat.downloadTable')"
        :aria-label="t('chat.downloadTable')"
        @click="download(table)"
      >
        <Download class="size-3.5!" />
      </button>
    </Teleport>
  </div>
</template>
<style scoped>
.prose :deep(.table-card) {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  margin-block: 1em;
}
.prose :deep(.table-actions) {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 4px 8px;
  background: var(--muted);
  color: var(--muted-foreground);
}
.prose :deep(tbody tr:last-child td) {
  border-bottom: 0;
}

.prose :deep(.markdown-table) {
  max-width: 100%;
  overflow-x: auto;
}
.prose :deep(table) {
  width: 100%;
  margin: 0;
  border-collapse: collapse;
}
.prose :deep(:is(th, td)) {
  padding: 8px 12px;
  text-align: start;
  border-bottom: 1px solid var(--border);
  min-width: 6rem;
}
.prose :deep(th) {
  background: var(--muted);
  font-weight: 500;
}
.prose :deep(code)::before,
.prose :deep(code)::after {
  content: none;
}
.prose :deep(:not(pre) > code) {
  background: var(--muted);
  border-radius: 4px;
  padding: 2px 5px;
  font-weight: 400;
}
.prose :deep(img) {
  max-height: 400px;
}
</style>
