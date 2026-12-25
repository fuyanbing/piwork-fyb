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
  FileText,
} from "lucide-vue-next";
import { computed } from "vue";
import Chart from "../../components/Chart.vue";
import State from "../../components/State.vue";
import { t, date } from "../../i18n";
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
function change(n: number | null) {
  return n === null
    ? "—"
    : (n > 0 ? "↑ " : "↓ ") + Math.abs(n).toFixed(1) + "%";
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
      value: tasks.total,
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
      ),
    },
    {
      label: "activeUsers",
      icon: Users,
      value: activeUsers.current,
      hint: change(activeUsers.changePct),
    },
    {
      label: "publishedSkills",
      icon: Database,
      value: skills.total,
      hint: t("dashboard.enabledCount", { count: skills.enabled }),
    },
    {
      label: "connectedTools",
      icon: PackageCheck,
      value: tools.total,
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
const bars = computed(() => ({
  legend: { left: 12, top: 8, icon: "circle" },
  grid: { top: 54, left: 42, right: 18, bottom: 32 },
  xAxis: {
    type: "category",
    data: data.value?.trend.map((r) => r.date.slice(5).replace("-", "/")),
    axisTick: { show: false },
  },
  yAxis: {
    type: "value",
    minInterval: 1,
    splitLine: { lineStyle: { type: "dashed", color: "#80808020" } },
  },
  series: [
    {
      type: "bar",
      stack: "tasks",
      name: tr("success"),
      data: data.value?.trend.map((r) => r.succeeded),
    },
    {
      type: "bar",
      stack: "tasks",
      name: tr("failed"),
      color: "#e2e4e9",
      data: data.value?.trend.map((r) => r.failed + r.aborted),
    },
  ],
}));
const donut = computed(() => ({
  legend: { orient: "vertical", right: "4%", top: "middle", icon: "circle" },
  series: [
    {
      type: "pie",
      center: ["34%", "50%"],
      radius: ["54%", "74%"],
      label: { show: false },
      data: data.value?.distribution.map((v) => ({
        name: backend(v.backend),
        value: v.count,
      })),
    },
  ],
}));
</script>
<template>
  <header class="toolbar">
    <h1 class="heading flex-1">{{ tr("overview") }}</h1>
    <button
      class="btn size-8 min-h-8! px-0!"
      :title="tr('refresh')"
      @click="load"
    >
      <RefreshCw />
    </button>
  </header>
  <p class="muted mt-2 mb-8">
    {{ tr("manageEnterpriseAiCapabilitiesToolsDataModels") }}
  </p>
  <State :loading="loading" :error="error" @retry="load">
    <template v-if="data">
      <section class="panel mb-4 grid grid-cols-2 lg:grid-cols-5">
        <article
          v-for="(item, i) in cards"
          class="flex min-h-[138px] flex-col justify-between border-r p-5 last:border-none"
          :key="item.label"
        >
          <div class="toolbar text-sm">
            <span
              class="grid size-11 place-items-center rounded-xl bg-sidebar-accent"
              ><component :is="item.icon" :size="24" /></span
            >{{ tr(item.label) }}
          </div>
          <div class="mt-3 flex flex-wrap items-end justify-between gap-1">
            <strong
              class="text-[26px] leading-none font-medium tracking-tight"
              >{{ item.value }}</strong><span
              class="text-right text-xs"
              :class="
                i < 3 &&
                (item.hint.startsWith('↓') ? 'text-red-500' : 'text-link')
              "
              >{{ item.hint
              }}<small v-if="i < 3" class="mt-1 block text-muted-foreground">{{
                tr("vsLastMonth")
              }}</small></span
            >
          </div>
        </article>
      </section>
      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
        <article class="panel xl:col-span-5">
          <h2 class="panel-title">
            {{ tr("taskTrends")
            }}<span class="badge">{{ tr("last30Days") }}</span>
          </h2>
          <Chart :option="bars" />
        </article>
        <article class="panel xl:col-span-4">
          <h2 class="panel-title">
            {{ tr("taskDistribution")
            }}<span class="badge">{{ tr("last30Days") }}</span>
          </h2>
          <p class="muted py-24 text-center" v-if="!data.metrics.tasks.total">
            {{ tr("noData") }}
          </p>
          <div class="relative" v-else>
            <Chart :option="donut" />
            <div
              class="pointer-events-none absolute left-[34%] top-1/2 -translate-1/2 text-center"
            >
              <strong class="text-xl">{{ data.metrics.tasks.total }}</strong>
              <div class="text-xs text-muted-foreground">
                {{ tr("totalTasks") }}
              </div>
            </div>
          </div>
        </article>
        <article class="panel xl:col-span-3">
          <h2 class="panel-title">
            {{ tr("systemStatus")
            }}<small class="text-xs font-normal text-muted-foreground">{{
              tr(
                data.services.every((s) => s.status === "operational")
                  ? "allOperational"
                  : "servicesPartial",
              )
            }}</small>
          </h2>
          <div
            v-for="s in data.services"
            :key="s.key"
            class="row min-h-[52px] text-xs"
          >
            <span
              class="size-2 rounded-full"
              :class="
                s.status === 'operational' ? 'bg-link' : 'bg-muted-foreground'
              "
            /><span class="flex-1">{{
              tr("service" + s.key.split("_").map(cap).join(""))
            }}</span
            ><span :class="s.status === 'operational' && 'text-link'">{{
              tr("status" + cap(s.status))
            }}</span>
          </div>
        </article>
        <article class="panel xl:col-span-5">
          <h2 class="panel-title">
            {{ tr("recentTasks")
            }}<RouterLink to="/admin/conversations"
              >{{ tr("viewAll") }} <ArrowRight :size="13"
            /></RouterLink>
          </h2>
          <div class="overflow-x-auto">
            <table class="data text-xs!">
              <thead>
                <tr>
                  <th>{{ tr("task") }}</th>
                  <th>{{ t("common.user") }}</th>
                  <th>{{ t("common.type") }}</th>
                  <th>{{ t("common.status") }}</th>
                  <th>{{ tr("started") }}</th>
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
                  <td class="text-link">
                    {{ t("profile.status." + row.status) }}
                  </td>
                  <td>{{ date(row.createdAt) }}</td>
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
          <div v-for="(s, i) in data.skills" :key="s.name" class="row text-xs">
            {{ i + 1 }}<Activity :size="17" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ s.displayName || s.name }}</p>
              <p class="truncate text-[11px] text-muted-foreground">
                {{ s.description }}
              </p>
            </div>
            {{ s.version }}
          </div>
          <p class="blank" v-if="!data.skills.length">{{ tr("noData") }}</p>
        </article>
        <article class="panel xl:col-span-3">
          <h2 class="panel-title">{{ tr("latestActivity") }}</h2>
          <div v-for="(a, i) in data.activities" :key="i" class="row text-xs">
            <span class="size-2 rounded-full bg-foreground" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ a.title }}</p>
              <p class="text-muted-foreground">
                {{ tr("activity" + cap(a.type)) }}
              </p>
            </div>
            <small>{{ date(a.at) }}</small>
          </div>
          <p v-if="!data.activities.length" class="blank">{{ tr("noData") }}</p>
        </article>
      </div></template
    ></State
  >
</template>
<style scoped>
.panel-title a {
  font-size: 12px;
  display: flex;
  gap: 4px;
  align-items: center;
  color: var(--link);
  font-weight: 400;
}
.blank {
  padding: 36px;
  text-align: center;
  color: var(--muted-foreground);
}
.data td,
.data th {
  padding: 10px;
  white-space: nowrap;
}
</style>
