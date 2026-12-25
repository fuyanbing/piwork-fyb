<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from "vue";
import { EditorState, type Command } from "prosemirror-state";
import { EditorView, Decoration, DecorationSet } from "prosemirror-view";
import {
  defaultMarkdownParser as parser,
  defaultMarkdownSerializer as serializer,
  schema,
} from "prosemirror-markdown";
import { exampleSetup } from "prosemirror-example-setup";
import { toggleMark, setBlockType, wrapIn } from "prosemirror-commands";
import { wrapInList } from "prosemirror-schema-list";
import { undo, redo } from "prosemirror-history";
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  Pilcrow,
  List,
  ListOrdered,
  TextQuote,
  Code,
  SquareCode,
  Undo2,
  Redo2,
} from "lucide-vue-next";
import "prosemirror-view/style/prosemirror.css";
import { t } from "../../i18n";

const props = defineProps<{
  modelValue: string;
  readonly?: boolean;
  highlights: string[];
}>();
const emit = defineEmits<{
  "update:modelValue": [string];
  suggestion: [number];
}>();
const host = ref<HTMLDivElement>();
let view: EditorView | undefined;
let last = props.modelValue;
const { nodes, marks } = schema;
const actions = [
  ["undo", Undo2, undo],
  ["redo", Redo2, redo],
  ["paragraph", Pilcrow, setBlockType(nodes.paragraph)],
  ["h1", Heading1, setBlockType(nodes.heading, { level: 1 })],
  ["h2", Heading2, setBlockType(nodes.heading, { level: 2 })],
  ["bold", Bold, toggleMark(marks.strong)],
  ["italic", Italic, toggleMark(marks.em)],
  ["inline", Code, toggleMark(marks.code)],
  ["code", SquareCode, setBlockType(nodes.code_block)],
  ["bullet", List, wrapInList(nodes.bullet_list)],
  ["numbered", ListOrdered, wrapInList(nodes.ordered_list)],
  ["quote", TextQuote, wrapIn(nodes.blockquote)],
] as const;
function execute(cmd: Command) {
  if (!view || props.readonly) return;
  cmd(view.state, view.dispatch, view);
  view.focus();
}
function state(text: string) {
  return EditorState.create({
    doc: parser.parse(text),
    plugins: exampleSetup({ schema, menuBar: false }),
  });
}
function decorations(s: EditorState) {
  const marks: Decoration[] = [];
  s.doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    props.highlights.forEach((text, i) => {
      const at = node.text!.indexOf(text);
      if (text && at >= 0)
        marks.push(
          Decoration.inline(pos + at, pos + at + text.length, {
            class: "suggestion-highlight",
            "data-change": String(i),
          }),
        );
    });
  });
  return DecorationSet.create(s.doc, marks);
}
onMounted(() => {
  view = new EditorView(host.value!, {
    state: state(props.modelValue),
    editable: () => !props.readonly,
    attributes: {
      role: "textbox",
      "aria-label": t("documents.content"),
      "aria-multiline": "true",
      class:
        "prose dark:prose-invert max-w-none min-h-72 px-4 py-3 outline-none",
    },
    decorations,
    handleClick(_, __, e) {
      const mark = (e.target as HTMLElement).closest<HTMLElement>(
        "[data-change]",
      );
      if (!mark) return false;
      emit("suggestion", Number(mark.dataset.change));
      return true;
    },
    dispatchTransaction(this: EditorView, transaction) {
      const next = this.state.apply(transaction);
      this.updateState(next);
      if (transaction.docChanged && !props.readonly) {
        last = serializer.serialize(next.doc);
        emit("update:modelValue", last);
      }
    },
  });
});
watch(
  () => props.modelValue,
  (value) => {
    if (value !== last) {
      last = value;
      view?.updateState(state(value));
    }
  },
);
watch(
  () => [props.readonly, props.highlights],
  () => view?.setProps({ editable: () => !props.readonly, decorations }),
);
onBeforeUnmount(() => view?.destroy());
</script>
<template>
  <section class="rounded-xl border overflow-hidden">
    <div
      v-if="!readonly"
      class="toolbar border-b bg-muted/40 p-1.5 gap-0!"
      role="toolbar"
    >
      <button
        type="button"
        v-for="[name, icon, action] in actions"
        :key="name"
        class="icon"
        :title="t('editor.' + name)"
        :aria-label="t('editor.' + name)"
        @mousedown.prevent
        @click="execute(action)"
      >
        <component :is="icon" />
      </button>
    </div>
    <div ref="host" class="max-h-[54vh] overflow-y-auto" />
  </section>
</template>
<style scoped>
:deep(.ProseMirror) {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
:deep(.ProseMirror p) {
  margin: 0.6em 0;
}
:deep(.suggestion-highlight) {
  background: #ffc10742;
  text-decoration: underline #d99a12;
  cursor: pointer;
}
</style>
