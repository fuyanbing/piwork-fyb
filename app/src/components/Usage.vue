<script setup lang="ts">
import { ElTooltip } from "element-plus";
import { computed, ref, onMounted, onUnmounted } from "vue";
import { t, locale } from "../i18n";
type Day = { date: string; count: number; tokens: number | null };
const props = defineProps<{
  activity: Day[];
  stats: { totalTokens: number; longestSeconds: number };
}>();
const mode = ref("daily");
const summary = computed(() => {
  const fmt = new Intl.NumberFormat(locale.value, {
    maximumFractionDigits: 2,
    notation: "compact",
  });
  let longest = 0,
    current = 0,
    peak = 0;
  for (const [index, day] of props.activity.entries()) {
    peak = Math.max(peak, day.tokens ?? 0);
    if (day.count) current++;
    else if (index < props.activity.length - 1) current = 0;
    longest = Math.max(current, longest);
  }
  return [
    [t("usage.totalTokens"), fmt.format(props.stats.totalTokens)],
    [t("usage.peak"), fmt.format(peak)],
    [
      t("profile.longest"),
      Math.floor(Math.max(0, props.stats.longestSeconds) / 60) +
        " " +
        t("profile.minutes"),
    ],
    [t("usage.currentStreak"), current + " " + t("usage.days")],
    [t("usage.longestStreak"), longest + " " + t("usage.days")],
  ];
});
const shades = [
  "bg-muted",
  "bg-blue-900 dark:bg-blue-950",
  "bg-blue-700",
  "bg-blue-500",
  "bg-blue-300",
];
const scroll = ref<HTMLElement>();
let observer: ResizeObserver;
onMounted(() => {
  observer = new ResizeObserver(() => {
    if (scroll.value) scroll.value.scrollLeft = scroll.value.scrollWidth;
  });
  observer.observe(scroll.value!);
});
onUnmounted(() => observer?.disconnect());
const weeks = computed(() => {
  const cells: (Day | null)[] = [];
  if (props.activity.length)
    cells.push(
      ...Array(
        new Date(props.activity[0].date + "T00:00:00Z").getUTCDay(),
      ).fill(null),
    );
  cells.push(...props.activity);
  let sum = 0,
    max = 1;
  const columns = [];
  const fmt = new Intl.NumberFormat(locale.value, {
    notation: "compact",
    maximumFractionDigits: 2,
  });
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    const total = week.reduce((n, d) => n + (d?.tokens ?? 0), 0);
    const month =
      week.find((d) => d?.date.endsWith("-01"))?.date ??
      (i === 0 ? week.find((d) => d)?.date : undefined);
    const days = week.map((d) => {
      if (!d) return null;
      sum += d.tokens ?? 0;
      const amount =
        mode.value === "weekly"
          ? total
          : mode.value === "cumulative"
            ? sum
            : (d.tokens ?? 0);
      max = Math.max(max, amount);
      const [, month, day] = d.date.split("-").map(Number);
      const title = t(
        d.tokens === null ? "usage.unrecorded" : "usage.dayTooltip",
        { month, day, tokens: fmt.format(d.tokens ?? 0) },
      );
      return { title, amount, date: d.date };
    });
    columns.push({
      days,
      month: month
        ? new Intl.DateTimeFormat(locale.value, {
            month: "short",
            timeZone: "UTC",
          }).format(new Date(month))
        : "",
    });
  }
  return { columns, max };
});
</script>
<template>
  <div
    class="mt-10 grid grid-cols-2 rounded-2xl border p-4 text-center sm:grid-cols-3 xl:grid-cols-5"
  >
    <div v-for="[label, value] in summary" :key="label" class="p-4">
      <strong class="text-xl font-semibold">{{ value }}</strong>
      <p class="muted mt-2">{{ label }}</p>
    </div>
  </div>
  <section class="mt-12">
    <h2 class="toolbar mb-6">
      <strong class="mr-auto text-lg">{{ t("usage.activity") }}</strong>
      <button
        v-for="key in ['daily', 'weekly', 'cumulative']"
        :key="key"
        class="rounded-lg px-3 py-2 text-sm"
        :aria-pressed="mode === key"
        :class="
          mode === key ? 'bg-accent font-medium' : 'muted hover:bg-accent'
        "
        @click="mode = key"
      >
        {{ t("usage." + key) }}
      </button>
    </h2>
    <div ref="scroll" class="overflow-x-auto pb-3">
      <div class="min-w-[760px]">
        <div
          class="grid gap-1.5"
          :style="{
            gridTemplateColumns:
              'repeat(' + weeks.columns.length + ',minmax(0,1fr))',
          }"
        >
          <div
            class="grid grid-rows-7 gap-1.5"
            v-for="(week, index) in weeks.columns"
            :key="index"
          >
            <template v-for="(cell, i) in week.days" :key="i">
              <ElTooltip
                v-if="cell"
                :content="cell.title"
                placement="top"
                :offset="6"
              >
                <button
                  class="aspect-square rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  :class="shades[Math.ceil((4 * cell.amount) / weeks.max)]"
                  :aria-label="cell.date + ': ' + cell.title"
                  :data-date="cell.date"
                /> </ElTooltip
              ><span v-else class="aspect-square" aria-hidden="true" />
            </template>
          </div>
        </div>
        <div
          class="mt-3 grid text-xs text-muted-foreground"
          :style="{
            gridTemplateColumns:
              'repeat(' + weeks.columns.length + ',minmax(0,1fr))',
          }"
        >
          <span
            v-for="(week, i) in weeks.columns"
            :key="i"
            class="whitespace-nowrap"
            >{{ week.month }}</span
          >
        </div>
      </div>
    </div>
    <div
      class="flex justify-end items-center gap-2 text-xs text-muted-foreground mt-3 mb-8"
    >
      {{ t("usage.less")
      }}<span
        v-for="color in shades"
        :key="color"
        class="size-3 rounded-sm"
        :style="{ background: color }"
      />{{ t("usage.more") }}
    </div>
    <p class="muted leading-6 text-xs">{{ t("usage.hint") }}</p>
  </section>
</template>
