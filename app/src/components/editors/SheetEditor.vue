<script setup lang="ts">
import {
  computed,
  ref,
  shallowRef,
  watch,
  nextTick,
  onBeforeUnmount,
} from "vue";
import { parse, unparse } from "papaparse";
import { Plus, Undo2, Redo2 } from "lucide-vue-next";
import { t } from "../../i18n";
const props = defineProps<{ modelValue: string; readonly?: boolean }>();
const emit = defineEmits<{ "update:modelValue": [string] }>();
const rows = shallowRef<string[][]>([]);
const height = 32,
  top = ref(0),
  count = ref(50),
  columns = ref(26),
  widths = ref<Record<number, number>>({});
const scroller = ref<HTMLElement>(),
  active = ref<[number, number]>([0, 0]);
const past = ref<string[]>([]),
  future = ref<string[]>([]);
let last = "";
function load(value: string) {
  last = value;
  rows.value = value
    ? parse<string[]>(value, { delimiter: ",", skipEmptyLines: false }).data
    : [];
  count.value = Math.max(50, rows.value.length);
  columns.value = rows.value.reduce(
    (width, row) => Math.max(width, row.length),
    26,
  );
}
watch(
  () => props.modelValue,
  (v) => {
    if (v !== last) {
      load(v);
      past.value = [];
      future.value = [];
    }
  },
  { immediate: true },
);
function col(n: number): string {
  return (
    (n >= 26 ? col(Math.floor(n / 26) - 1) : "") +
    String.fromCharCode(65 + (n % 26))
  );
}
const start = computed(() =>
  Math.max(0, Math.min(count.value - 1, Math.floor(top.value / height) - 4)),
);
const visible = computed(() =>
  Array.from(
    { length: Math.min(count.value - start.value, 42) },
    (_, i) => i + start.value,
  ),
);
function publish(value: string) {
  last = value;
  emit("update:modelValue", value);
}
let baseline = "",
  grouped = false;

const end = ref<[number, number]>();
const selection = computed(() => {
  const [r, c] = active.value;
  const [y, x] = end.value ?? active.value;
  return {
    first: Math.min(r, y),
    last: Math.max(r, y),
    left: Math.min(c, x),
    right: Math.max(c, x),
  };
});
function selected(r: number, c: number) {
  const { first, last, left, right } = selection.value;
  return !!end.value && r >= first && r <= last && c >= left && c <= right;
}
function extend(e: MouseEvent, r: number, c: number) {
  if (e.shiftKey && scroller.value?.contains(document.activeElement)) {
    e.preventDefault();
    end.value = [r, c];
  } else end.value = undefined;
}
function rangeValues(clear = false) {
  const { first, last, left, right } = selection.value;
  return Array.from({ length: last - first + 1 }, (_, y) =>
    Array.from({ length: right - left + 1 }, (_, x) =>
      clear ? "" : (rows.value[first + y]?.[left + x] ?? ""),
    ),
  );
}
function copyCells(e: ClipboardEvent) {
  if (!end.value || !e.clipboardData) return;
  e.preventDefault();
  e.clipboardData.setData(
    "text/plain",
    unparse(rangeValues(), { delimiter: "\t", newline: "\n" }),
  );
}
function begin(r: number, c: number) {
  end.value = undefined;
  active.value = [r, c];
  baseline = rows.value[r]?.[c] || "";
  grouped = false;
}
function edit(r: number, c: number, values: string[][], typing = false) {
  if (props.readonly) return;
  const next = rows.value.slice();
  values.forEach((cells, dy) => {
    while (next.length <= r + dy) next.push([]);
    const copy = next[r + dy].slice();
    while (copy.length < c) copy.push("");
    cells.forEach((value, x) => (copy[c + x] = value));
    next[r + dy] = copy;
    columns.value = Math.max(columns.value, copy.length);
  });
  const value = unparse(next, { newline: "\n" });
  if (value === last) return;
  if (!typing || !grouped) past.value = [...past.value.slice(-29), last];
  future.value = [];
  grouped = typing;
  rows.value = next;
  count.value = Math.max(count.value, next.length);
  publish(value);
}
function history(from: string[], to: string[]) {
  if (!from.length || props.readonly) return;
  grouped = false;
  end.value = undefined;
  to.push(last);
  load(from.pop()!);
  publish(last);
}
async function focus(r: number, c: number) {
  const el = scroller.value;
  if (!el) return;
  r = Math.max(0, Math.min(count.value - 1, r));
  c = Math.max(0, Math.min(columns.value - 1, c));
  active.value = [r, c];
  if (r * height < el.scrollTop) el.scrollTop = r * height;
  if ((r + 2) * height > el.scrollTop + el.clientHeight)
    el.scrollTop = (r + 2) * height - el.clientHeight;
  top.value = el.scrollTop;
  await nextTick();
  const input = el.querySelector<HTMLInputElement>(
    '[data-cell="' + r + "-" + c + '"]',
  );
  input?.focus();
  input?.select();
}
function key(e: KeyboardEvent, r: number, c: number) {
  if (e.isComposing) return;
  const input = e.target as HTMLInputElement;
  if (end.value) {
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      edit(selection.value.first, selection.value.left, rangeValues(true));
      return;
    }
    if (e.key === "Escape") {
      end.value = undefined;
      return;
    }
    if (!e.ctrlKey && !e.metaKey && e.key !== "Control" && e.key !== "Meta")
      end.value = undefined;
  }
  const dir = e.shiftKey ? -1 : 1;
  if (
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === "z" &&
    input.value === (rows.value[r]?.[c] || "")
  ) {
    e.preventDefault();
    if (e.shiftKey) history(future.value, past.value);
    else history(past.value, future.value);
    return;
  }
  let x = c,
    y = r;
  switch (e.key) {
    case "Escape":
      edit(r, c, [[baseline]], true);
      input.select();
      return;
    case "ArrowDown":
      y++;
      break;
    case "ArrowUp":
      y--;
      break;
    case "ArrowLeft":
      if (input.selectionStart !== 0) return;
      x--;
      break;
    case "ArrowRight":
      if (input.selectionEnd !== input.value.length) return;
      x++;
      break;
    case "Enter":
      y += dir;
      break;
    case "Tab":
      x += dir;
      if (x >= columns.value) {
        x = 0;
        y++;
      } else if (x < 0) {
        x = columns.value - 1;
        y--;
      }
      break;
    default:
      return;
  }
  if (y < 0 || x < 0 || y >= count.value || x >= columns.value) return;
  e.preventDefault();
  input.blur();
  void focus(y, x);
}
function paste(e: ClipboardEvent, r: number, c: number) {
  const value = e.clipboardData?.getData("text/plain");
  if (!value || props.readonly || !/[\t\r\n]/.test(value)) return;
  e.preventDefault();
  const matrix = parse<string[]>(value.replace(/\r?\n$/, ""), {
    delimiter: "\t",
  }).data;
  edit(r, c, matrix);
  void focus(r, c);
}
let stop: () => void = () => {};
function resize(e: PointerEvent, c: number) {
  stop();
  const initial = widths.value[c] || 120;
  const move = (v: PointerEvent) => {
    widths.value[c] = Math.max(62, initial + v.clientX - e.clientX);
  };
  stop = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop);
}
onBeforeUnmount(() => stop());
</script>
<template>
  <div class="toolbar mb-2">
    <span class="badge">{{ col(active[1]) }}{{ active[0] + 1 }}</span>
    <template v-if="!readonly">
      <button
        type="button"
        class="icon"
        :disabled="!past.length"
        :title="t('editor.undo')"
        @click="history(past, future)"
      >
        <Undo2 />
      </button>
      <button
        type="button"
        class="icon"
        :disabled="!future.length"
        :title="t('editor.redo')"
        @click="history(future, past)"
      >
        <Redo2 />
      </button>
      <button type="button" class="btn" @click="focus(count++, active[1])">
        <Plus />{{ t("editor.row") }}
      </button>
      <button type="button" class="btn" @click="focus(active[0], columns++)">
        <Plus />{{ t("editor.column") }}
      </button>
    </template>
  </div>
  <div
    class="sheet h-[52vh] overflow-auto rounded-lg border"
    ref="scroller"
    @copy="copyCells"
    @scroll="top = scroller!.scrollTop"
  >
    <table role="grid" :aria-rowcount="count" :aria-colcount="columns">
      <thead>
        <tr>
          <th class="sticky left-0 z-20!"></th>
          <th
            v-for="n in columns"
            :key="n"
            :style="{ minWidth: (widths[n - 1] || 120) + 'px' }"
          >
            {{ col(n - 1)
            }}<span
              v-if="!readonly"
              class="absolute inset-y-0 right-0 w-2 cursor-col-resize"
              @pointerdown.prevent="resize($event, n - 1)"
            />
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="start" :style="{ height: start * height + 'px' }"></tr>
        <tr v-for="r in visible" :key="r">
          <th class="sticky left-0">{{ r + 1 }}</th>
          <td
            v-for="n in columns"
            :key="n"
            :aria-selected="selected(r, n - 1)"
            @mousedown="extend($event, r, n - 1)"
          >
            <input
              :aria-label="col(n - 1) + (r + 1)"
              :value="rows[r]?.[n - 1] || ''"
              :readonly="readonly"
              :data-cell="r + '-' + (n - 1)"
              :tabindex="r === active[0] && n === active[1] + 1 ? 0 : -1"
              @focus="begin(r, n - 1)"
              @keydown="key($event, r, n - 1)"
              @input="
                edit(
                  r,
                  n - 1,
                  [[($event.target as HTMLInputElement).value]],
                  true,
                )
              "
              @paste="paste($event, r, n - 1)"
            />
          </td>
        </tr>
        <tr
          :style="{ height: (count - start - visible.length) * height + 'px' }"
        ></tr>
      </tbody>
    </table>
  </div>
</template>
<style scoped>
table {
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
}
td,
th {
  height: 32px;
  padding: 0;
  border-right: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
th {
  background: var(--muted);
  font-weight: 500;
  min-width: 50px;
  z-index: 1;
}
thead th {
  position: sticky;
  top: 0;
  z-index: 2;
}
input {
  display: block;
  width: 100%;
  min-width: 0;
  field-sizing: content;
  height: 31px;
  padding: 0 8px;
  outline: none;
}
td[aria-selected="true"] {
  background: color-mix(in srgb, #3986fa 14%, transparent);
}
input:focus {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}
</style>
