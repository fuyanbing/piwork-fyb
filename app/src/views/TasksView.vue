<script setup lang="ts">
import { useRouter } from "vue-router";
import { useChatStore } from "../stores/chat";
import { useUploadLimit } from "../composables/uploadLimit";
import type { LibraryFile } from "../types/library";
import LibraryPicker from "../components/LibraryPicker.vue";
import { computed, ref } from "vue";
import {
  Clock3,
  ArrowUp,
  Filter,
  Ellipsis,
  Paperclip,
  Files,
  CalendarClock,
  Share,
  Newspaper,
  Radar,
  Lightbulb,
  X,
  Pause,
  Play,
  Trash2,
  PenLine,
  History,
  Plus,
  RotateCw,
} from "lucide-vue-next";
import { ElDialog, ElPopover, ElMessage } from "element-plus";
import { t, date } from "../i18n";
import { apiFetch } from "../api/client";
import {
  useResource,
  request,
  confirmAction,
  copy,
} from "../composables/actions";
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
const chat = useChatStore();
const { withinLimit } = useUploadLimit();
const attachments = ref<(File | LibraryFile)[]>([]),
  input = ref<HTMLInputElement>(),
  picker = ref(false),
  menu = ref(false);
function attach(items: (File | LibraryFile)[]) {
  picker.value = false;
  if (input.value) input.value.value = "";
  if (items.length + attachments.value.length > 5) {
    ElMessage.warning(t("common.attachmentLimit", { count: 5, limit: 5 }));
    return;
  }
  if (withinLimit(items.filter((f): f is File => f instanceof File)))
    attachments.value.push(...items);
}
async function plan() {
  if (!quick.value.trim()) return;
  chat.taskAttachments = attachments.value.slice();
  try {
    const failure = await router.push({
      path: "/",
      query: {
        prompt: t("scheduledTasks.createPrompt", { text: quick.value.trim() }),
      },
    });
    if (failure) chat.taskAttachments = [];
  } catch (e) {
    chat.taskAttachments = [];
    throw e;
  }
}
async function shareTask(task: Task) {
  const data = {
    title: task.taskType,
    text:
      task.prompt + "\n" + task.schedule.cron + " · " + task.schedule.timezone,
    url: location.href,
  };
  if (!navigator.share)
    return copy([data.title, data.text, data.url].join("\n"));
  try {
    await navigator.share(data);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError"))
      ElMessage.error(t("scheduledTasks.shareFailed"));
  }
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
  <section class="page max-w-3xl! px-6! pb-16! pt-8! md:px-8! md:pt-16!">
    <header class="mb-12 flex items-start justify-between gap-4">
      <div>
        <h1 class="heading text-[32px]! leading-10!">
          {{ t("scheduledTasks.title") }}
        </h1>
        <p class="mt-1 text-base text-muted-foreground">
          {{ t("scheduledTasks.description") }}
        </p>
      </div>
      <ElPopover trigger="click" placement="bottom-end" :show-arrow="false">
        <template #reference
          ><button class="btn border-none bg-muted">
            <Filter />{{ t("scheduledTasks." + mode) }}
          </button></template
        >
        <button
          v-for="key in ['all', 'enabled', 'paused']"
          :key="key"
          class="item"
          :class="mode === key && 'active'"
          @click="mode = key"
        >
          {{ t("scheduledTasks." + key) }}
        </button>
      </ElPopover>
    </header>
    <ul v-if="attachments.length" class="toolbar mb-3">
      <li
        v-for="(file, index) in attachments"
        :key="index"
        class="badge toolbar max-w-full"
      >
        <span class="min-w-0 flex-1 truncate">{{ file.name }}</span><button
          class="icon"
          :title="t('common.delete')"
          @click="attachments.splice(index, 1)"
        >
          <X />
        </button>
      </li>
    </ul>
    <input
      type="file"
      multiple
      hidden
      ref="input"
      @change="attach(Array.from(input?.files || []))"
    />
    <LibraryPicker
      v-if="picker"
      :limit="5 - attachments.length"
      @selected="attach"
      @close="picker = false"
    />
    <form
      class="panel mb-10 flex items-center gap-2 rounded-full! px-3 py-2 shadow-sm"
      @submit.prevent="plan"
    >
      <ElPopover
        v-model:visible="menu"
        trigger="click"
        placement="bottom-start"
        :show-arrow="false"
        :width="420"
      >
        <template #reference
          ><button
            type="button"
            class="icon"
            :aria-label="t('chat.uploadMenu')"
          >
            <Plus /></button
        ></template>
        <button
          class="item"
          :disabled="attachments.length >= 5"
          @click="
            menu = false;
            input?.click();
          "
        >
          <Paperclip />{{ t("chat.uploadMenu")
          }}<span class="muted">{{ t("chat.uploadFromComputer") }}</span>
        </button>
        <button
          class="item"
          :disabled="attachments.length >= 5"
          @click="
            menu = false;
            picker = true;
          "
        >
          <Files />{{ t("chat.pickDocuments")
          }}<span class="muted">{{ t("chat.browseDocuments") }}</span>
        </button>
        <hr />
        <button
          class="item"
          @click="
            menu = false;
            start();
          "
        >
          <CalendarClock />{{ t("scheduledTasks.manual")
          }}<span class="muted">{{ t("scheduledTasks.manualHint") }}</span>
        </button></ElPopover
      >
      <textarea
        rows="1"
        @keydown.enter.exact.prevent="!$event.isComposing && plan()"
        class="min-w-0 flex-1 resize-none py-2 text-base outline-none"
        v-model="quick"
        :placeholder="t('scheduledTasks.schedule')"
      />
      <button
        class="icon rounded-full! bg-foreground! text-background!"
        :aria-label="t('scheduledTasks.scheduleWithAI')"
        :disabled="!quick.trim()"
      >
        <ArrowUp />
      </button>
    </form>
    <State :loading="loading" :error="error" @retry="load">
      <div>
        <div
          v-for="task in list"
          :key="task.id"
          class="group flex min-h-24 items-center gap-3 rounded-md px-4 py-4 hover:bg-muted"
        >
          <Clock3 class="text-muted-foreground" :size="19" />
          <button
            class="min-w-0 flex-1 text-left"
            @click="action(task, 'history')"
          >
            <p class="truncate text-base font-medium">{{ task.taskType }}</p>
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
            class="icon md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
            :title="t('scheduledTasks.edit')"
            @click="start(task)"
          >
            <PenLine />
          </button>
          <ElPopover
            trigger="click"
            placement="bottom-end"
            :show-arrow="false"
            :width="192"
          >
            <template #reference
              ><button
                class="icon md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                :title="t('scheduledTasks.more')"
              >
                <Ellipsis /></button
            ></template>
            <button
              class="item"
              :title="t('scheduledTasks.viewResult')"
              @click="action(task, 'history')"
            >
              <History />{{ t("scheduledTasks.viewResult") }}
            </button>
            <button
              class="item"
              :title="t('scheduledTasks.runNow')"
              :disabled="busy || task.status === 'running'"
              @click="action(task, 'run')"
            >
              <Play />{{ t("scheduledTasks.runNow") }}
            </button>
            <button
              class="item"
              :title="
                t(
                  task.enabled
                    ? 'scheduledTasks.pause'
                    : 'scheduledTasks.resume',
                )
              "
              :disabled="busy"
              @click="action(task, task.enabled ? 'pause' : 'resume')"
            >
              <Pause v-if="task.enabled" /><RotateCw v-else />{{
                t(
                  task.enabled
                    ? "scheduledTasks.pause"
                    : "scheduledTasks.resume",
                )
              }}
            </button>
            <button
              class="item danger"
              :title="t('common.delete')"
              :disabled="busy"
              @click="action(task, 'delete')"
            >
              <Trash2 />{{ t("common.delete") }}
            </button>
            <button class="item" @click="shareTask(task)">
              <Share />{{ t("scheduledTasks.share") }}
            </button></ElPopover
          >
        </div>
        <div v-if="!list.length" class="py-10 text-center font-medium">
          <Clock3 class="mx-auto mb-3 text-muted-foreground" :size="20" />{{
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
    <h2
      class="mx-4 mb-2 mt-5 border-t border-dashed pt-7 text-base font-medium text-muted-foreground"
    >
      {{ t("scheduledTasks.recommended") }}
    </h2>
    <div class="grid gap-1">
      <button
        v-for="(icon, key) in {
          news: Newspaper,
          radar: Radar,
          inspiration: Lightbulb,
        }"
        :key="key"
        class="flex min-h-20 items-center gap-3 rounded-md px-4 py-3 text-left hover:bg-muted"
        @click="start(undefined, key)"
      >
        <span
          class="grid size-10 shrink-0 place-items-center text-muted-foreground"
          ><component :is="icon" :size="20"
        /></span>
        <div class="min-w-0 flex-1">
          <span class="text-base font-medium">{{
            t("scheduledTasks." + key + "Title")
          }}</span>
          <p class="muted mt-1">
            {{ t("scheduledTasks." + key + "Description") }}
          </p>
        </div>
        <Plus class="text-muted-foreground" :size="20" />
      </button>
    </div>
    <ElDialog
      width="512"
      class="task-dialog"
      :model-value="!!form"
      @close="form = undefined"
      :title="t(editing ? 'scheduledTasks.edit' : 'scheduledTasks.schedule')"
    >
      <p class="dialog-description">{{ t("scheduledTasks.editorHint") }}</p>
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
            :placeholder="t('scheduledTasks.instructionsHint')"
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
        <div class="dialog-actions">
          <button type="button" class="btn cancel" @click="form = undefined">
            {{ t("common.cancel") }}
          </button>
          <button :disabled="busy" class="btn solid">
            {{ t("scheduledTasks.save") }}
          </button>
        </div>
      </form></ElDialog
    >
    <ElDialog
      class="task-dialog"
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
