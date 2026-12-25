<script setup lang="ts">
import { ref, computed } from "vue";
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
  invalid.value = days < 0 || days >= 93;
  if (!invalid.value) active.value = { ...filters.value };
}
function format(v?: number | null) {
  return v == null ? "—" : Math.round(v).toLocaleString();
}
function delta(v: number | null) {
  return v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(1) + "%";
}
const keys = ["departments", "roles", "models"] as const;
const chart = computed(() => ({
  legend: { type: "scroll", top: 8 },
  grid: { left: 70, right: 26, top: 56, bottom: 36 },
  xAxis: {
    type: "category",
    data: data.value?.trend.map((r) => r.day.slice(5)),
  },
  yAxis: { type: "value" },
  series: data.value?.models.map((m, index) => ({
    type: "line",
    name: m.key,
    smooth: true,
    data: data.value?.trend.map((v) => v.values[index]),
  })),
}));
</script>
<template>
  <h1 class="heading">{{ tr("title") }}</h1>
  <p class="muted mt-2">{{ tr("description") }}</p>
  <form class="toolbar my-6 items-end!" @submit.prevent="apply">
    <label class="label"
      >{{ tr("start")
      }}<input type="date" class="field" required v-model="filters.start"
    /></label>
    <label class="label"
      >{{ tr("end")
      }}<input type="date" class="field" required v-model="filters.end"
    /></label>
    <label class="label"
      >{{ tr("organization")
      }}<select class="field" v-model="filters.department">
        <option value="all">{{ tr("all") }}</option>
        <option value="none">{{ tr("unassigned") }}</option>
        <option v-for="d in data?.departmentOptions" :key="d.id" :value="d.id">
          {{ d.name }}
        </option>
      </select></label
    >
    <button class="btn solid">{{ tr("apply") }}</button><span
      v-if="invalid"
      class="error"
      >{{ tr("invalid") }}</span
    >
  </form>
  <State :loading="loading" :error="error" @retry="load"
    ><template v-if="data">
      <div class="panel grid grid-cols-2 md:grid-cols-4">
        <div
          v-for="k in ['tokens', 'users', 'conversations', 'average']"
          :key="k"
          class="border-r p-5"
        >
          <p class="muted">{{ tr(k) }}</p>
          <strong class="my-3 block text-2xl">{{
            format(data.summary[k])
          }}</strong
          ><span class="muted"
            >{{ tr("previous") }} {{ delta(data.changes[k]) }}</span
          >
        </div>
      </div>
      <p class="muted my-4">
        {{
          t("tokenStatistics.coverage", {
            recorded: data.summary.recorded || 0,
            completed: data.summary.completed || 0,
          })
        }}
      </p>
      <section class="panel mb-5">
        <h2 class="panel-title">{{ tr("trend") }}</h2>
        <Chart v-if="data.models.length" class="h-72" :option="chart" />
        <p class="muted p-14 text-center" v-else>{{ tr("empty") }}</p>
      </section>
      <div class="grid gap-4 xl:grid-cols-3">
        <article v-for="k in keys" :key="k" class="panel">
          <h2 class="panel-title">{{ tr(k) }}</h2>
          <div v-for="row in data[k]" :key="row.id" class="row">
            <span class="min-w-0 flex-1 truncate">{{ row.key }}</span
            >{{ format(row.tokens)
            }}<span class="badge">{{ delta(row.change) }}</span>
          </div>
          <p class="muted p-10 text-center" v-if="!data[k].length">
            {{ tr("empty") }}
          </p>
        </article>
      </div>
    </template></State
  >
</template>
