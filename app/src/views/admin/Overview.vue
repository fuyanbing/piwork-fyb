<script setup lang="ts">
import {
  Box,
  CircleCheck,
  Users,
  Database,
  PackageCheck,
  RefreshCw,
  ArrowRight,
  Activity,
  ChevronDown,
  Presentation,
  SearchCheck,
  FileText,
} from "lucide-vue-next";
import { computed } from "vue";
import Chart from "../../components/Chart.vue";
import State from "../../components/State.vue";
import { chartTheme } from "../../chart-theme";
import { t, date, locale } from "../../i18n";
import { useResource } from "../../composables/actions";
type Count = { total: number; enabled: number };
type Overview = {
  metrics: {
    tasks: { total: number; changePct: number | null };
    successRate: { rate: number | null; previousRate: number | null };
    activeUsers: { current: number; changePct: number | null };
    skills: Count;
    tools: Count;
  };
  activities: { title: string; at: string; type: string }[];
  trend: { date: string; succeeded: number; failed: number; aborted: number }[];
  distribution: { backend: string; count: number }[];
  services: { key: string; status: string }[];
  recentRuns: {
    runId: string;
    durationMs: number | null;
    chatId: string;
    chatTitle: string;
    userName: string;
    backend: string;
    status: string;
    createdAt: string;
  }[];
  skills: {
    name: string;
    description: string;
    enabled: boolean;
    version: string;
    displayName: string;
  }[];
};
const { data, loading, error, load } = useResource<Overview | null>(
  () => "/api/admin/overview",
  null,
);
const tr = (key: string) => t("dashboard." + key);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
function change(n: number | null, unit = "%") {
  return n === null
    ? "—"
    : (n >= 0 ? "↑ " : "↓ ") + Math.round(Math.abs(n) * 10) / 10 + unit;
}
const cards = computed(() => {
  if (!data.value) return [];
  const {
    tasks,
    successRate: rate,
    activeUsers,
    skills,
    tools,
  } = data.value.metrics;
  return [
    {
      label: "totalTasks",
      icon: Box,
      value: tasks.total.toLocaleString(locale.value),
      hint: change(tasks.changePct),
    },
    {
      label: "successRate",
      icon: CircleCheck,
      value: rate.rate === null ? "—" : rate.rate + "%",
      hint: change(
        rate.rate !== null && rate.previousRate !== null
          ? rate.rate - rate.previousRate
          : null,
        " " + tr("percentagePoints"),
      ),
    },
    {
      label: "activeUsers",
      icon: Users,
      value: activeUsers.current.toLocaleString(locale.value),
      hint: change(activeUsers.changePct),
    },
    {
      label: "publishedSkills",
      icon: Database,
      value: skills.total.toLocaleString(locale.value),
      hint: t("dashboard.enabledCount", { count: skills.enabled }),
    },
    {
      label: "connectedTools",
      icon: PackageCheck,
      value: tools.total.toLocaleString(locale.value),
      hint: t("dashboard.enabledCount", { count: tools.enabled }),
    },
  ];
});
function backend(value: string) {
  return value === "in_process"
    ? tr("inProcess")
    : value === "sandbox_rpc"
      ? tr("sandboxRpc")
      : value;
}
const distribution = computed(() => data.value?.distribution ?? []);
const total = computed(() =>
  distribution.value.reduce((sum, item) => sum + item.count, 0),
);
function backendColor(value: string) {
  return chartTheme.value.palette[value === "sandbox_rpc" ? 1 : 0];
}
function shortDay(value: string) {
  const [, month, day] = value.split("-");
  return Number(month) + "/" + Number(day);
}
const bars = computed(() => {
  const chart = chartTheme.value,
    trend = data.value?.trend ?? [];
  return {
    animationDuration: 550,
    color: [chart.palette[0], chart.neutralSeries],
    grid: { bottom: 24, containLabel: true, left: 12, right: 10, top: 20 },
    series: [
      {
        barMaxWidth: 11,
        data: trend.map((point) => point.succeeded),
        emphasis: { disabled: true },
        name: t("dashboard.success"),
        stack: "tasks",
        type: "bar",
      },
      {
        barMaxWidth: 11,
        data: trend.map((point) => point.failed),
        emphasis: { disabled: true },
        name: t("dashboard.failed"),
        stack: "tasks",
        type: "bar",
      },
    ],
    tooltip: {
      renderMode: "richText",
      backgroundColor: chart.tooltipBackground,
      borderWidth: 0,
      textStyle: { color: chart.tooltipText, fontSize: 11 },
      trigger: "axis",
    },
    xAxis: {
      axisLabel: { color: chart.axisLabel, fontSize: 11, interval: 4 },
      axisLine: { lineStyle: { color: chart.axisLine } },
      axisTick: { show: false },
      data: trend.map((point) => shortDay(point.date)),
      type: "category",
    },
    yAxis: {
      axisLabel: { color: chart.axisLabel, fontSize: 11 },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: chart.splitLine, type: "dashed" } },
      type: "value",
    },
  };
});
const donut = computed(() => {
  const chart = chartTheme.value;
  return {
    animationDuration: 550,
    series: [
      {
        avoidLabelOverlap: false,
        data: distribution.value.map((item) => ({
          itemStyle: { color: backendColor(item.backend) },
          name: backend(item.backend),
          value: item.count,
        })),
        emphasis: { scale: false },
        label: {
          color: chart.donutCenter,
          fontSize: 21,
          fontWeight: 600,
          formatter: `${total.value.toLocaleString(locale.value)}\n{small|${t("dashboard.totalTasks")}}`,
          lineHeight: 30,
          position: "center",
          rich: {
            small: {
              color: chart.donutCaption,
              fontSize: 11,
              fontWeight: 400,
            },
          },
          show: true,
        },
        labelLine: { show: false },
        radius: ["60%", "83%"],
        type: "pie",
      },
    ],
    tooltip: {
      renderMode: "richText",
      backgroundColor: chart.tooltipBackground,
      borderWidth: 0,
      formatter: "{b}: {c} ({d}%)",
      textStyle: { color: chart.tooltipText, fontSize: 11 },
      trigger: "item",
    },
  };
});
const serviceSummary = computed(() => {
  const states = data.value?.services.map((v) => v.status) ?? [];
  if (states.every((v) => v === "operational"))
    return ["allOperational", "text-link"];
  if (states.includes("error")) return ["servicesError", "text-destructive"];
  if (states.includes("degraded")) return ["statusDegraded", "text-warning"];
  return ["servicesPartial", "text-muted-foreground"];
});
function serviceColor(status: string) {
  return status === "operational"
    ? "text-link"
    : status === "error"
      ? "text-destructive"
      : status === "degraded"
        ? "text-warning"
        : "text-muted-foreground";
}
function duration(ms: number | null) {
  if (ms == null) return "—";
  const seconds = Math.max(1, Math.round(ms / 1000));
  return (
    Math.floor(seconds / 60) +
    "m " +
    String(seconds % 60).padStart(2, "0") +
    "s"
  );
}
function relativeTime(at: string) {
  const seconds = (Date.parse(at) - Date.now()) / 1000;
  const format = new Intl.RelativeTimeFormat(locale.value, { numeric: "auto" });
  for (const [unit, size] of [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ] as const)
    if (Math.abs(seconds) >= size)
      return format.format(Math.round(seconds / size), unit);
  return format.format(0, "second");
}
const runState: Record<string, string> = {
  settled: "runSettled",
  aborted: "runAborted",
  failed: "runFailed",
};
const skillIcons = [Activity, Presentation, FileText, SearchCheck, Users];
</script>
<template>
  <header class="toolbar">
    <h1 class="heading flex-1">{{ tr("overview") }}</h1>
    <button
      class="btn size-8 min-h-8! px-0!"
      :disabled="loading"
      :aria-label="tr('refresh')"
      :title="tr('refresh')"
      @click="load"
    >
      <RefreshCw />
    </button>
  </header>
  <p class="muted mt-2 mb-8 leading-6">
    {{ tr("manageEnterpriseAiCapabilitiesToolsDataModels") }}
  </p>
  <State :loading="loading" :error="error" @retry="load">
    <template v-if="data">
      <section
        class="panel mb-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5"
      >
        <article
          v-for="(item, i) in cards"
          class="min-h-[126px] border-b p-5 last:border-b-0 sm:odd:border-r xl:border-b-0 xl:border-r xl:last:border-r-0"
          :key="item.label"
        >
          <div
            class="flex items-center gap-3 text-sm font-medium text-muted-foreground"
          >
            <span
              class="grid size-11 place-items-center rounded-xl"
              :class="
                i === 0
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-foreground'
              "
              ><component :is="item.icon" :size="24" /></span
            >{{ tr(item.label) }}
          </div>
          <div class="mt-3 flex flex-wrap items-end justify-between gap-1">
            <strong
              class="text-[27px] leading-none font-medium tracking-tight"
              >{{ item.value }}</strong><span
              class="pb-0.5 text-right text-xs leading-[19px] font-semibold"
              :class="
                i < 3 &&
                (item.hint === '—'
                  ? 'text-muted-foreground'
                  : item.hint.startsWith('↓')
                    ? 'text-destructive'
                    : 'text-link')
              "
              >{{ item.hint
              }}<small
                v-if="i < 3"
                class="mt-0.5 block text-xs leading-[19px] font-normal text-muted-foreground"
                >{{ tr("vsLastMonth") }}</small
              ></span
            >
          </div>
        </article>
      </section>
      <div class="grid gap-4 grid-cols-1 xl:grid-cols-12">
        <article class="panel xl:col-span-5">
          <h2 class="panel-title">
            {{ tr("taskTrends")
            }}<span class="range"
              >{{ tr("last30Days") }}<ChevronDown :size="14"
            /></span>
          </h2>
          <div
            class="flex items-center gap-5 px-5 pt-3 text-xs text-muted-foreground"
          >
            <span
              v-for="(key, i) in ['success', 'failed']"
              :key="key"
              class="flex items-center gap-2"
              ><i
                class="size-2.5 rounded-full"
                :style="{
                  backgroundColor: i ? 'var(--border)' : chartTheme.palette[0],
                }"
              />{{ tr(key) }}</span
            >
          </div>
          <Chart
            class="h-[203px] w-full px-2"
            :aria-label="tr('successfulAndFailedTasksOverTheLast')"
            :option="bars"
          />
        </article>
        <article class="panel xl:col-span-4">
          <h2 class="panel-title">
            {{ tr("taskDistribution")
            }}<span class="range"
              >{{ tr("last30Days") }}<ChevronDown :size="14"
            /></span>
          </h2>
          <p
            v-if="!total"
            class="flex min-h-[225px] items-center justify-center text-xs text-muted-foreground"
          >
            {{ tr("noData") }}
          </p>
          <div v-else class="flex min-h-[225px] items-center gap-2 px-4 py-3">
            <Chart
              class="h-[190px] min-w-0 flex-1"
              :aria-label="tr('taskTypeDistributionChart')"
              :option="donut"
            />
            <ul class="w-[145px] shrink-0 space-y-2.5">
              <li
                v-for="item in distribution"
                :key="item.backend"
                class="flex items-center gap-2 text-xs"
              >
                <i
                  class="size-2.5 rounded-full"
                  :style="{ backgroundColor: backendColor(item.backend) }"
                />
                <span class="flex-1 text-muted-foreground">{{
                  backend(item.backend)
                }}</span>
                <strong class="font-medium"
                  >{{ Math.round((item.count / total) * 100) }}%</strong
                >
              </li>
            </ul>
          </div>
        </article>
        <article class="panel xl:col-span-3">
          <h2 class="panel-title">
            {{ tr("systemStatus")
            }}<span
              class="flex items-center gap-2 text-xs"
              :class="serviceSummary[1]"
              ><i class="size-2.5 rounded-full bg-current" />{{
                tr(serviceSummary[0])
              }}</span
            >
          </h2>
          <ul class="px-5 py-1">
            <li
              v-for="s in data.services"
              :key="s.key"
              class="flex h-[34px] items-center border-b text-xs last:border-0"
            >
              <i
                class="mr-3 size-2.5 rounded-full bg-current"
                :class="serviceColor(s.status)"
              />
              <span class="flex-1 text-muted-foreground">{{
                tr("service" + s.key.split("_").map(cap).join(""))
              }}</span>
              <span class="font-medium" :class="serviceColor(s.status)">{{
                tr("status" + cap(s.status))
              }}</span>
            </li>
          </ul>
        </article>
        <article class="panel xl:col-span-5">
          <h2 class="panel-title">
            {{ tr("recentTasks")
            }}<RouterLink to="/admin/conversations"
              >{{ tr("viewAll") }} <ArrowRight :size="13"
            /></RouterLink>
          </h2>
          <div class="overflow-x-auto">
            <table class="data min-w-[580px] text-[11px]!">
              <thead>
                <tr>
                  <th>{{ tr("task") }}</th>
                  <th>{{ t("common.user") }}</th>
                  <th>{{ t("common.type") }}</th>
                  <th>{{ t("common.status") }}</th>
                  <th>{{ tr("started") }}</th>
                  <th>{{ tr("duration") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in data.recentRuns" :key="row.runId">
                  <td>
                    <RouterLink
                      :to="{
                        path: '/admin/conversations',
                        query: { id: row.chatId },
                      }"
                      class="flex max-w-44 items-center gap-2"
                      ><FileText :size="13" /><span class="truncate">{{
                        row.chatTitle
                      }}</span></RouterLink
                    >
                  </td>
                  <td>{{ row.userName }}</td>
                  <td>{{ backend(row.backend) }}</td>
                  <td
                    :class="
                      row.status === 'settled'
                        ? 'text-link'
                        : row.status === 'failed'
                          ? 'text-destructive'
                          : row.status === 'aborted'
                            ? 'text-muted-foreground'
                            : 'text-warning'
                    "
                  >
                    {{ tr(runState[row.status] ?? "runActive") }}
                  </td>
                  <td>{{ date(row.createdAt) }}</td>
                  <td>{{ duration(row.durationMs) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="!data.recentRuns.length" class="blank">{{ tr("noData") }}</p>
        </article>
        <article class="panel xl:col-span-4">
          <h2 class="panel-title">
            {{ tr("recentSkills")
            }}<RouterLink to="/admin/skills"
              >{{ tr("viewAll") }} <ArrowRight :size="13"
            /></RouterLink>
          </h2>
          <div
            v-for="(s, i) in data.skills"
            :key="s.name"
            class="flex h-[49px] items-center gap-3 px-5 text-xs"
          >
            {{ i + 1
            }}<span
              class="grid size-8 place-items-center rounded-md"
              :class="i ? 'bg-muted' : 'bg-primary/10 text-primary'"
              ><component :is="skillIcons[i % skillIcons.length]" :size="16"
            /></span>
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ s.displayName || s.name }}</p>
              <p class="truncate text-[11px] text-muted-foreground">
                {{ s.description }}
              </p>
            </div>
            {{ s.enabled ? s.version || "—" : tr("statusDisabled") }}
          </div>
          <p class="blank" v-if="!data.skills.length">{{ tr("noData") }}</p>
        </article>
        <article class="panel xl:col-span-3">
          <h2 class="panel-title">
            {{ tr("latestActivity")
            }}<RouterLink to="/admin"
              >{{ tr("viewAll") }}<ArrowRight :size="14"
            /></RouterLink>
          </h2>
          <ol
            class="relative px-5 py-2 before:absolute before:bottom-6 before:left-[23px] before:top-6 before:w-px before:bg-border"
          >
            <li
              v-for="(a, i) in data.activities"
              :key="i"
              class="relative flex min-h-12 gap-3 pl-5"
            >
              <i
                class="absolute left-0 top-2 size-2.5 rounded-full ring-4 ring-card"
                :class="
                  a.type === 'scheduled_task'
                    ? 'bg-warning'
                    : ['sandbox', 'tool'].includes(a.type)
                      ? 'bg-link'
                      : 'bg-primary'
                "
              />
              <div class="min-w-0 flex-1">
                <p class="truncate text-xs font-medium">{{ a.title }}</p>
                <p class="truncate text-[10px] text-muted-foreground">
                  {{
                    tr(
                      "activity" +
                        (a.type === "scheduled_task" ? "Task" : cap(a.type)),
                    )
                  }}
                </p>
              </div>
              <time
                class="shrink-0 pt-0.5 text-[10px] text-muted-foreground"
                :title="date(a.at)"
                >{{ relativeTime(a.at) }}</time
              >
            </li>
          </ol>
          <p v-if="!data.activities.length" class="blank">{{ tr("noData") }}</p>
        </article>
      </div></template
    ></State
  >
</template>
<style scoped>
.panel-title {
  font-weight: 500;
}
.range {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  border-radius: 6px;
  border: 1px solid var(--hairline-strong);
  padding: 0 12px;
  font-size: 12px;
  color: var(--muted-foreground);
  font-weight: 400;
}

.panel-title a {
  font-size: 12px;
  display: flex;
  gap: 4px;
  align-items: center;
  color: var(--link);
  font-weight: 400;
}
.blank {
  padding: 24px;
  font-size: 12px;
  text-align: center;
  color: var(--muted-foreground);
}
.data td,
.data th {
  padding: 8px 16px;
  white-space: nowrap;
}
</style>
