<script setup lang="ts">
import { ref, computed } from "vue";
import {
  Database,
  Users,
  MessageSquare,
  Clock,
  RefreshCw,
} from "lucide-vue-next";
import { chartTheme } from "../../chart-theme";
import { t } from "../../i18n";
import { useResource } from "../../composables/actions";
import State from "../../components/State.vue";
import Chart from "../../components/Chart.vue";
type Group = {
  key: string;
  id: string;
  tokens: number | null;
  users: number;
  conversations: number;
  change: number | null;
};
type Stats = {
  departmentOptions: { id: string; name: string }[];
  summary: Record<string, number | null>;
  changes: Record<string, number | null>;
  trend: { day: string; values: (number | null)[] }[];
  models: Group[];
  departments: Group[];
  roles: Group[];
};
const tr = (key: string) => t("tokenStatistics." + key);
const filters = ref({
  start: new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10),
  end: new Date().toISOString().slice(0, 10),
  department: "all",
});
const active = ref({ ...filters.value }),
  invalid = ref(false);
const { data, error, loading, load } = useResource<Stats | null>(
  () => "/api/admin/token-statistics?" + new URLSearchParams(active.value),
  null,
);
function apply() {
  const days =
    (Date.parse(filters.value.end) - Date.parse(filters.value.start)) /
    86400000;
  invalid.value = !Number.isFinite(days) || days < 0 || days >= 93;
  if (invalid.value) return;
  if (JSON.stringify(active.value) === JSON.stringify(filters.value))
    void load();
  else active.value = { ...filters.value };
}
function format(v?: number | null) {
  return v == null ? "—" : Math.round(v).toLocaleString();
}
const metrics = {
  tokens: Database,
  users: Users,
  conversations: MessageSquare,
  average: Clock,
};
const rankings = computed(() =>
  (["departments", "roles"] as const).map((key, index) => {
    const rows = data.value?.[key] ?? [];
    const max = rows.reduce((v, row) => Math.max(v, row.tokens ?? 0), 1);
    return { key, rows, max, color: chartTheme.value.palette[index * 2] };
  }),
);
function delta(v: number | null) {
  return v == null
    ? tr("noComparison")
    : (v >= 0 ? "↑ " : "↓ ") + Math.abs(v).toFixed(1) + "%";
}
const trendOption = computed(() => {
  const theme = chartTheme.value;
  const stats = data.value;
  return {
    color: theme.palette,
    grid: { bottom: 36, left: 65, right: 16, top: 54 },
    legend: {
      formatter: (name: string) => name.split(" / ").at(-1) ?? name,
      textStyle: { color: theme.axisLabel },
      top: 0,
      type: "scroll",
    },
    series: stats?.models.map((model, index) => ({
      barMaxWidth: 24,
      data: stats.trend.map((r) => r.values[index]),
      name: model.key,
      stack: "tokens",
      type: "bar",
    })),
    tooltip: {
      backgroundColor: theme.tooltipBackground,
      renderMode: "richText",
      textStyle: { color: theme.tooltipText },
      trigger: "axis",
    },
    xAxis: {
      axisLabel: { color: theme.axisLabel },
      axisLine: { lineStyle: { color: theme.axisLine } },
      axisTick: { show: false },
      data: stats?.trend.map((r) => r.day.slice(5).replace("-", "/")),
      type: "category",
    },
    yAxis: {
      axisLabel: {
        color: theme.axisLabel,
        formatter: (v: number) =>
          Intl.NumberFormat(undefined, { notation: "compact" }).format(v),
      },
      splitLine: { lineStyle: { color: theme.splitLine, type: "dashed" } },
      type: "value",
    },
  };
});
const pieOption = computed(() => {
  const theme = chartTheme.value;
  const stats = data.value;
  return {
    color: theme.palette,
    graphic: [
      {
        left: "center",
        style: {
          fill: theme.donutCenter,
          fontSize: 24,
          fontWeight: 600,
          text:
            stats?.summary.tokens === null
              ? "—"
              : Intl.NumberFormat(undefined, { notation: "compact" }).format(
                  stats?.summary.tokens ?? 0,
                ),
        },
        top: "42%",
        type: "text",
      },
      {
        left: "center",
        style: {
          fill: theme.donutCaption,
          fontSize: 12,
          text: tr("totalToken"),
        },
        top: "57%",
        type: "text",
      },
    ],
    series: [
      {
        data: stats?.models
          .filter((m) => m.tokens !== null)
          .map((m) => ({ name: m.key, value: m.tokens })),
        itemStyle: {
          borderColor: theme.axisLine,
          borderRadius: 3,
          borderWidth: 2,
        },
        label: { show: false },
        radius: ["64%", "85%"],
        type: "pie",
      },
    ],
    tooltip: {
      formatter: "{b}\n{c} Token ({d}%)",
      renderMode: "richText",
      trigger: "item",
    },
  };
});
</script>
<template>
  <section class="flex min-w-0 flex-col gap-5">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="heading">{{ tr("title") }}</h1>
      <form class="flex flex-wrap items-end gap-2" @submit.prevent="apply">
        <label
          ><span class="sr-only">{{ tr("start") }}</span
          ><input
            type="date"
            class="field h-9 rounded-md!"
            required
            v-model="filters.start"
        /></label>
        <label
          ><span class="sr-only">{{ tr("end") }}</span
          ><input
            type="date"
            class="field h-9 rounded-md!"
            required
            v-model="filters.end"
        /></label>
        <label
          ><span class="sr-only">{{ tr("organization") }}</span
          ><select
            class="h-9 max-w-48 rounded-md border border-input bg-background px-3 text-sm"
            v-model="filters.department"
          >
            <option value="all">{{ tr("all") }}</option>
            <option value="none">{{ tr("unassigned") }}</option>
            <option
              v-for="d in data?.departmentOptions"
              :key="d.id"
              :value="d.id"
            >
              {{ d.name }}
            </option>
          </select></label
        >
        <button class="btn" :disabled="loading">
          <RefreshCw />{{ tr("apply") }}
        </button>
      </form>
    </header>
    <p v-if="invalid" class="error" role="alert">{{ tr("invalid") }}</p>
    <State :loading="loading" :error="error" @retry="load">
      <template v-if="data">
        <p class="sr-only">
          {{ active.start }} ~ {{ active.end }} ·
          {{
            t("tokenStatistics.coverage", {
              recorded: data.summary.recorded || 0,
              completed: data.summary.completed || 0,
            })
          }}
        </p>
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article
            v-for="(icon, k) in metrics"
            :key="k"
            class="panel flex flex-col gap-4 rounded-xl p-6 pt-5"
          >
            <div class="flex items-center gap-3">
              <span
                class="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-primary"
                ><component :is="icon" :size="20"
              /></span>
              <p class="muted">{{ tr(k) }}</p>
            </div>
            <div class="flex items-end justify-between gap-2">
              <p
                class="min-w-0 truncate text-2xl font-semibold tabular-nums"
                :title="format(data.summary[k])"
              >
                {{ format(data.summary[k]) }}
              </p>
              <div
                class="shrink-0 text-right text-xs leading-[19px] text-muted-foreground"
              >
                <p>{{ delta(data.changes[k]) }}</p>
                <p class="mt-1">{{ tr("previous") }}</p>
              </div>
            </div>
          </article>
        </div>
        <section class="panel rounded-xl p-6">
          <h2>{{ tr("trend") }}</h2>
          <Chart
            :aria-label="tr('trend')"
            class="h-64 w-full"
            :option="trendOption"
          />
        </section>
        <div class="grid gap-4 xl:grid-cols-3">
          <article class="panel rounded-xl p-6">
            <h2>{{ tr("models") }}</h2>
            <div class="flex flex-wrap items-center gap-3">
              <Chart
                :aria-label="tr('models')"
                class="size-48 shrink-0"
                :option="pieOption"
              />
              <div class="flex min-w-0 flex-1 flex-col gap-3">
                <div
                  class="flex items-center gap-2 text-xs"
                  v-for="(m, i) in data.models"
                  :key="m.key"
                >
                  <i
                    class="size-2 shrink-0 rounded-full"
                    :style="{
                      backgroundColor:
                        chartTheme.palette[i % chartTheme.palette.length],
                    }"
                  />
                  <span class="min-w-0 flex-1 truncate" :title="m.key">{{
                    m.key.split(" / ").at(-1)
                  }}</span>
                  <span class="tabular-nums text-muted-foreground">{{
                    format(m.tokens)
                  }}</span>
                </div>
                <p v-if="!data.models.length" class="muted">
                  {{ tr("empty") }}
                </p>
              </div>
            </div>
          </article>
          <article
            v-for="group in rankings"
            :key="group.key"
            class="panel rounded-xl p-6"
          >
            <h2>{{ tr(group.key) }}</h2>
            <div class="flex max-h-64 flex-col gap-4 overflow-y-auto">
              <p v-if="!group.rows.length" class="muted py-12 text-center">
                {{ tr("empty") }}
              </p>
              <div
                class="grid grid-cols-[minmax(0,1fr)_minmax(50px,1fr)_auto] items-center gap-3 text-sm"
                v-for="row in group.rows"
                :key="row.id"
              >
                <span class="truncate" :title="row.key">{{ row.key }}</span>
                <div class="h-2.5 overflow-hidden rounded-sm bg-muted">
                  <div
                    class="h-full rounded-sm"
                    :style="{
                      backgroundColor: group.color,
                      width: ((row.tokens ?? 0) / group.max) * 100 + '%',
                    }"
                  />
                </div>
                <span
                  class="text-right text-xs tabular-nums text-muted-foreground"
                  >{{ format(row.tokens) }}
                  <span class="ml-2">{{
                    data.summary.tokens
                      ? (
                          ((row.tokens ?? 0) / data.summary.tokens) *
                          100
                        ).toFixed(0) + "%"
                      : "—"
                  }}</span></span
                >
              </div>
            </div>
          </article>
        </div>
        <section class="panel rounded-xl p-6">
          <h2>{{ tr("details") }}</h2>
          <div class="max-h-96 overflow-auto">
            <table
              class="w-full min-w-[760px] text-left text-sm"
              :aria-label="tr('details')"
            >
              <thead
                class="sticky top-0 bg-muted text-xs text-muted-foreground"
              >
                <tr>
                  <th
                    class="px-4 py-3 font-medium"
                    scope="col"
                    v-for="key in [
                      'rank',
                      'department',
                      'users',
                      'conversations',
                      'tokens',
                      'average',
                      'change',
                    ]"
                    :key="key"
                  >
                    {{ tr(key) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(row, i) in data.departments"
                  :key="row.id"
                  class="border-b last:border-0"
                >
                  <td class="px-4 py-3">{{ i + 1 }}</td>
                  <th scope="row" class="px-4 py-3 font-normal">
                    {{ row.key }}
                  </th>
                  <td class="px-4 py-3 tabular-nums">
                    {{ format(row.users) }}
                  </td>
                  <td class="px-4 py-3 tabular-nums">
                    {{ format(row.conversations) }}
                  </td>
                  <td class="px-4 py-3 tabular-nums">
                    {{ format(row.tokens) }}
                  </td>
                  <td class="px-4 py-3 tabular-nums">
                    {{
                      format(
                        row.tokens == null || !row.users
                          ? null
                          : row.tokens / row.users,
                      )
                    }}
                  </td>
                  <td class="px-4 py-3 text-muted-foreground">
                    {{ delta(row.change) }}
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-if="!data.departments.length" class="muted py-10 text-center">
              {{ tr("empty") }}
            </p>
          </div>
        </section>
      </template></State
    >
  </section>
</template>
<style scoped>
h2 {
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  letter-spacing: -0.025em;
  margin-bottom: 24px;
}
</style>
