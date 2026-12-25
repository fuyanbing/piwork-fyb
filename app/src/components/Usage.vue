<script setup lang="ts">
import { computed, ref } from "vue";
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
const shades = ["var(--muted)", "#c7defe", "#82b5fc", "#438cf7", "#195bcc"];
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
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    const total = week.reduce((n, d) => n + (d?.tokens ?? 0), 0);
    const month = week.find((d) => d?.date.endsWith("-01"))?.date;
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
        d.tokens === null && mode.value === "daily"
          ? "usage.unrecorded"
          : "usage.dayTooltip",
        { month, day, tokens: amount.toLocaleString(locale.value) },
      );
      return { title, amount };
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
  <div class="panel grid grid-cols-2 sm:grid-cols-5 py-6 gap-y-6 text-center">
    <div
      v-for="[label, value] in summary"
      :key="label"
      class="border-r last:border-0"
    >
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
        class="px-3 py-1 rounded-full"
        :aria-pressed="mode === key"
        :class="mode === key ? 'bg-muted' : 'muted'"
        @click="mode = key"
      >
        {{ t("usage." + key) }}
      </button>
    </h2>
    <div class="overflow-auto">
      <div class="flex min-w-[650px] gap-[3px] pb-2">
        <div
          class="flex-1 min-w-0"
          v-for="(week, index) in weeks.columns"
          :key="index"
        >
          <div
            v-for="(cell, i) in week.days"
            :key="i"
            class="aspect-square mb-[3px] rounded-[3px]"
            :title="cell?.title"
            :style="{
              background: cell
                ? shades[Math.ceil((4 * cell.amount) / weeks.max)]
                : 'transparent',
            }"
          />
          <span class="muted block whitespace-nowrap text-xs mt-2">{{
            week.month
          }}</span>
        </div>
      </div>
    </div>
    <div class="flex justify-end items-center gap-1.5 muted my-4">
      {{ t("usage.less")
      }}<span
        v-for="color in shades"
        :key="color"
        class="size-3 rounded-sm"
        :style="{ background: color }"
      />{{ t("usage.more") }}
    </div>
    <p class="muted leading-6">{{ t("usage.hint") }}</p>
  </section>
</template>
