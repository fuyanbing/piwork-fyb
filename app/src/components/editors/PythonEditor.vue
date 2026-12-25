<script setup lang="ts">
import { ref, watch, onBeforeUnmount, onMounted, nextTick } from "vue";
import { basicSetup } from "codemirror";
import { EditorView } from "@codemirror/view";
import { EditorState, Compartment } from "@codemirror/state";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";
import { Play, Square, Trash2, X } from "lucide-vue-next";
import { t } from "../../i18n";
import type { Output } from "../../runtime/python";
const props = defineProps<{ modelValue: string; readonly?: boolean }>();
const emit = defineEmits<{ "update:modelValue": [string]; error: [string] }>();
const host = ref<HTMLElement>(),
  log = ref<HTMLElement>(),
  running = ref(false),
  show = ref(false);
const results = ref<Output[]>([]);
const theme = new Compartment(),
  access = new Compartment();
const getTheme = () =>
  document.documentElement.classList.contains("dark") ? oneDark : [];
const getAccess = () => [
  EditorState.readOnly.of(!!props.readonly),
  EditorView.editable.of(!props.readonly),
];
let editor: EditorView | undefined, controller: AbortController | undefined;
const observer = new MutationObserver(() =>
  editor?.dispatch({ effects: theme.reconfigure(getTheme()) }),
);
onMounted(() => {
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  editor = new EditorView({
    parent: host.value,
    doc: props.modelValue,
    extensions: [
      basicSetup,
      python(),
      theme.of(getTheme()),
      access.of(getAccess()),
      EditorView.updateListener.of((update) => {
        if (
          update.docChanged &&
          update.state.doc.toString() !== props.modelValue
        )
          emit("update:modelValue", update.state.doc.toString());
      }),
    ],
  });
});
watch(
  () => props.modelValue,
  (value) => {
    if (editor && value !== editor.state.doc.toString())
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: value },
      });
  },
);
watch(
  () => props.readonly,
  () => editor?.dispatch({ effects: access.reconfigure(getAccess()) }),
);
onBeforeUnmount(() => {
  controller?.abort();
  editor?.destroy();
  observer.disconnect();
});
function append(item: Output) {
  results.value.push(item);
  void nextTick(() => {
    if (log.value) log.value.scrollTop = log.value.scrollHeight;
  });
}
async function run() {
  if (running.value || props.readonly) return;
  const code = props.modelValue;
  running.value = true;
  show.value = true;
  const task = (controller = new AbortController());
  const timer = setTimeout(() => task.abort(Error(t("editor.timeout"))), 60000);
  if (results.value.length > 2000) results.value = [];
  append({ type: "stdout", text: "▶ Python" });
  emit("error", "");
  try {
    const { runPython } = await import("../../runtime/python");
    await runPython(code, append, task.signal);
  } catch (err) {
    const text =
      err instanceof DOMException && err.name === "AbortError"
        ? t("editor.stopped")
        : String(err);
    append({ type: "stderr", text });
    if (!task.signal.aborted) emit("error", text);
  } finally {
    clearTimeout(timer);
    running.value = false;
  }
}
</script>
<template>
  <div class="toolbar mb-2">
    <span class="badge">Python</span>
    <button
      v-if="!readonly"
      class="btn solid ml-auto"
      :title="t('artifactActions.executeCode')"
      @click="running ? controller?.abort() : run()"
    >
      <Square v-if="running" /><Play v-else />{{
        t(running ? "editor.stop" : "artifactActions.run")
      }}
    </button>
    <button v-if="!show && results.length" class="btn" @click="show = true">
      {{ t("common.console") }}
    </button>
  </div>
  <div class="code overflow-hidden rounded-lg border" ref="host" />
  <section v-if="show" class="mt-2 rounded-lg border">
    <header class="toolbar border-b px-3 py-1 text-sm">
      {{ t("common.console")
      }}<span v-if="running" class="muted">{{ t("editor.running") }}</span>
      <button
        class="icon ml-auto"
        :title="t('editor.clear')"
        @click="results = []"
      >
        <Trash2 />
      </button>
      <button class="icon" :title="t('common.close')" @click="show = false">
        <X />
      </button>
    </header>
    <div
      role="log"
      ref="log"
      class="h-40 min-h-20 max-h-[65vh] resize-y overflow-auto p-3 font-mono text-xs"
      :aria-label="t('common.output')"
    >
      <template v-for="(item, i) in results" :key="i">
        <img
          v-if="item.type === 'image'"
          :src="item.text"
          :alt="t('common.output')"
        />
        <pre
          v-else
          class="whitespace-pre-wrap break-all"
          :class="{ 'text-red-500': item.type === 'stderr' }"
          >{{ item.text + "\n" }}</pre>
      </template>
    </div>
  </section>
</template>
<style scoped>
.code :deep(.cm-scroller) {
  min-height: 28vh;
  max-height: 48vh;
  overflow: auto;
}
.code :deep(.cm-editor.cm-focused) {
  outline: none;
}
</style>
