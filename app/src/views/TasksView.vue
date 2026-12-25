<script setup lang="ts">
import { useRouter } from "vue-router";
import { ArrowUp, PlusCircle } from "lucide-vue-next";
import { computed, ref } from "vue";
import {
  Clock3,
  Pause,
  Play,
  Trash2,
  PenLine,
  History,
  Plus,
  RotateCw,
} from "lucide-vue-next";
import { ElDialog } from "element-plus";
import { t, date } from "../i18n";
import { apiFetch } from "../api/client";
import { useResource, request, confirmAction } from "../composables/actions";
import State from "../components/State.vue";
type Form = {
  taskType: string;
  prompt: string;
  schedule: { cron: string; timezone: string };
};
type Task = Form & {
  id: string;
  enabled: boolean;
  status: string;
  nextRunAt: string | null;
  lastResult?: string;
  chatId?: string;
  errorMessage?: string;
};
type Run = {
  id: string;
  status: string;
  startedAt: string;
  chatId?: string;
  errorMessage?: string;
};
const api = "/api/scheduled-tasks";
const { data, loading, error, load } = useResource<Task[]>(() => api, []);
const quick = ref(""),
  router = useRouter();
function plan() {
  if (quick.value.trim())
    router.push({
      path: "/",
      query: {
        prompt: t("scheduledTasks.createPrompt", { text: quick.value.trim() }),
      },
    });
}
const mode = ref("all"),
  editing = ref(""),
  busy = ref(false),
  form = ref<Form>(),
  history = ref<{ task: Task; runs: Run[] }>();
const list = computed(() =>
  data.value.filter(
    (row) => mode.value === "all" || (mode.value === "enabled") === row.enabled,
  ),
);
const presets = {
  dailyPreset: "0 9 * * *",
  weekdaysPreset: "0 9 * * 1-5",
  mondayPreset: "0 9 * * 1",
  hourly: "0 * * * *",
};
function start(task?: Task, preset = "") {
  editing.value = task?.id || "";
  form.value = {
    taskType:
      task?.taskType || (preset ? t("scheduledTasks." + preset + "Title") : ""),
    prompt:
      task?.prompt || (preset ? t("scheduledTasks." + preset + "Query") : ""),
    schedule: {
      cron: task?.schedule.cron || presets.dailyPreset,
      timezone:
        task?.schedule.timezone ||
        Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  };
}
async function save() {
  busy.value = true;
  try {
    await request(
      api + (editing.value ? "/" + editing.value : ""),
      editing.value ? "PATCH" : "POST",
      form.value,
    );
    form.value = undefined;
    await load();
  } finally {
    busy.value = false;
  }
}
async function action(task: Task, action: string) {
  if (action === "history") {
    history.value = await apiFetch(api + "/" + task.id);
    return;
  }
  if (
    action === "delete" &&
    !(await confirmAction(
      t("scheduledTasks.deleteTitle", { name: task.taskType }),
      t("scheduledTasks.deleteHint"),
    ))
  )
    return;
  busy.value = true;
  try {
    await request(
      api + "/" + task.id,
      action === "delete" ? "DELETE" : "POST",
      action === "delete" ? undefined : { action },
    );
    await load();
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="page max-w-[780px] lg:pt-20!">
    <header class="toolbar">
      <h1 class="heading text-3xl! flex-1">{{ t("scheduledTasks.title") }}</h1>
      <button class="icon" :title="t('dashboard.refresh')" @click="load">
        <RotateCw /></button
      ><button class="btn solid" @click="start()">
        <Plus />{{ t("scheduledTasks.schedule") }}
      </button>
    </header>
    <p class="muted mb-7 mt-2">{{ t("scheduledTasks.description") }}</p>
    <form
      class="toolbar panel rounded-full! p-3 shadow-sm mb-8"
      @submit.prevent="plan"
    >
      <button
        type="button"
        class="icon"
        @click="start()"
        :title="t('scheduledTasks.manual')"
      >
        <PlusCircle />
      </button>
      <input
        class="flex-1 outline-none text-base"
        v-model="quick"
        :placeholder="t('scheduledTasks.scheduleWithAI')"
      />
      <button
        class="icon bg-foreground! text-background! rounded-full!"
        :title="t('scheduledTasks.schedule')"
        :disabled="!quick.trim()"
      >
        <ArrowUp />
      </button>
    </form>
    <div v-if="data.length" class="toolbar mb-4">
      <h2 class="mr-auto text-base font-medium">
        {{ t("scheduledTasks.myTasks") }}
      </h2>
      <button
        v-for="key in ['all', 'enabled', 'paused']"
        :key="key"
        class="rounded-lg px-3 py-1.5"
        :class="mode === key && 'bg-muted'"
        @click="mode = key"
      >
        {{ t("scheduledTasks." + key) }}
      </button>
    </div>
    <State :loading="loading" :error="error" @retry="load">
      <div :class="list.length > 0 && 'panel'">
        <div v-for="task in list" :key="task.id" class="row">
          <Clock3 class="text-muted-foreground" :size="19" />
          <button
            class="min-w-[160px] flex-1 text-left"
            @click="action(task, 'history')"
          >
            <p class="font-semibold">{{ task.taskType }}</p>
            <p class="muted truncate">{{ task.prompt }}</p>
            <small
              >{{ task.schedule.cron }} {{ task.schedule.timezone }}
              {{
                task.enabled
                  ? t("scheduledTasks.nextRun", { time: date(task.nextRunAt) })
                  : t("scheduledTasks.paused")
              }}</small
            >
          </button>
          <button
            class="icon"
            :title="t('scheduledTasks.viewResult')"
            @click="action(task, 'history')"
          >
            <History />
          </button>
          <button
            class="icon"
            :title="t('scheduledTasks.edit')"
            @click="start(task)"
          >
            <PenLine />
          </button>
          <button
            class="icon"
            :title="t('scheduledTasks.runNow')"
            :disabled="busy || task.status === 'running'"
            @click="action(task, 'run')"
          >
            <Play />
          </button>
          <button
            class="icon"
            :title="
              t(task.enabled ? 'scheduledTasks.pause' : 'scheduledTasks.resume')
            "
            :disabled="busy"
            @click="action(task, task.enabled ? 'pause' : 'resume')"
          >
            <Pause v-if="task.enabled" /><RotateCw v-else />
          </button>
          <button
            class="icon"
            :title="t('common.delete')"
            :disabled="busy"
            @click="action(task, 'delete')"
          >
            <Trash2 />
          </button>
        </div>
        <div v-if="!list.length" class="muted py-14 text-center">
          <Clock3 class="mx-auto mb-4" :size="32" />{{
            t(
              mode === "all"
                ? "scheduledTasks.empty"
                : "scheduledTasks.noMatches",
            )
          }}
          <p class="muted mt-1">{{ t("scheduledTasks.emptyHint") }}</p>
        </div>
      </div></State
    >
    <h2 class="mb-4 mt-10 text-base font-medium">
      {{ t("scheduledTasks.recommendedTasks") }}
    </h2>
    <div class="grid gap-1">
      <button
        v-for="key in ['news', 'radar', 'inspiration']"
        :key="key"
        class="rounded-xl p-3 text-left hover:bg-muted"
        @click="start(undefined, key)"
      >
        <strong>{{ t("scheduledTasks." + key + "Title") }}</strong>
        <p class="muted mt-1">
          {{ t("scheduledTasks." + key + "Description") }}
        </p>
      </button>
    </div>
    <ElDialog
      :model-value="!!form"
      @close="form = undefined"
      :title="t(editing ? 'scheduledTasks.edit' : 'scheduledTasks.schedule')"
    >
      <form v-if="form" class="grid gap-4" @submit.prevent="save">
        <label class="label"
          >{{ t("scheduledTasks.name")
          }}<input
            class="field"
            v-model.trim="form.taskType"
            maxlength="64"
            required
        /></label>
        <label class="label"
          >{{ t("scheduledTasks.instructions")
          }}<textarea
            class="field"
            v-model.trim="form.prompt"
            rows="4"
            maxlength="10000"
            required
          />
        </label>
        <div class="toolbar">
          <button
            type="button"
            class="badge"
            v-for="(value, key) in presets"
            :key="key"
            @click="form.schedule.cron = value"
          >
            {{ t("scheduledTasks." + key) }}
          </button>
        </div>
        <label class="label"
          >{{ t("scheduledTasks.cron")
          }}<input
            class="field"
            v-model.trim="form.schedule.cron"
            required
          /><span class="muted">{{ t("scheduledTasks.cronHint") }}</span></label
        >
        <label class="label"
          >{{ t("scheduledTasks.timezone")
          }}<input class="field" v-model.trim="form.schedule.timezone" required
        /></label>
        <button :disabled="busy" class="btn solid">
          {{ t("scheduledTasks.save") }}
        </button>
      </form></ElDialog
    >
    <ElDialog
      :model-value="!!history"
      @close="history = undefined"
      :title="history?.task.taskType"
    >
      <template v-if="history"
        ><p class="whitespace-pre-wrap">
          {{ history.task.lastResult || history.task.errorMessage }}
        </p>
        <p class="muted my-4">
          {{
            t("scheduledTasks.historyTitle", {
              timezone: history.task.schedule.timezone,
            })
          }}
        </p>
        <p v-if="!history.runs.length">{{ t("scheduledTasks.noHistory") }}</p>
        <div class="row" v-for="r in history.runs" :key="r.id">
          {{ date(r.startedAt) }} · {{ r.status }} {{ r.errorMessage
          }}<RouterLink
            v-if="r.chatId"
            class="text-link"
            :to="'/chat/' + r.chatId"
            >{{ t("scheduledTasks.openResult") }}</RouterLink
          >
        </div></template
      >
    </ElDialog>
  </section>
</template>
