<script setup lang="ts">
import { ref } from "vue";
import { ElSwitch, ElDialog } from "element-plus";
import { Plus, Pencil, Trash2, Plug, Terminal, Globe } from "lucide-vue-next";
import State from "../../components/State.vue";
import { useResource, request, confirmAction } from "../../composables/actions";
import { t } from "../../i18n";
type Server = {
  id: string;
  name: string;
  transport: string;
  args: string[];
  url: string;
  command: string;
  headers: Record<string, string>;
  env: Record<string, string>;
  description: string;
  enabled: boolean;
};
const path = "/api/admin/mcp-servers";
const { data, loading, error, load } = useResource<{ servers: Server[] }>(
  () => path,
  { servers: [] },
);
const tr = (k: string) => t("mcpServers." + k);
const editing = ref(false),
  busy = ref(false);
const blank = () => ({
  id: "",
  name: "",
  description: "",
  url: "",
  command: "",
  args: "",
  transport: "stdio",
  headers: "",
  env: "",
  enabled: true,
});
const form = ref(blank());
const nameInput = ref<HTMLInputElement>();
const descriptionInput = ref<HTMLInputElement>();
function lines(record: Record<string, string>) {
  return Object.entries(record || {})
    .map(([key, val]) => key + "=" + val)
    .join("\n");
}
function parse(text: string) {
  return Object.fromEntries(
    text
      .split("\n")
      .filter((v) => v.trim())
      .map((v) => {
        const i = v.indexOf("=");
        if (i < 1) throw new Error(tr("invalidKeyValue"));
        return [v.slice(0, i).trim(), v.slice(i + 1).trim()];
      }),
  );
}
function show(s?: Server) {
  form.value = s
    ? {
        ...s,
        url: s.url || "",
        command: s.command || "",
        args: s.args.join("\n"),
        headers: lines(s.headers),
        env: lines(s.env),
      }
    : blank();
  editing.value = true;
}
async function change(id: string, method: string, body?: unknown) {
  if (busy.value) return;
  busy.value = true;
  try {
    await request(path + (id ? "/" + id : ""), method, body);
    editing.value = false;
    await load();
  } finally {
    busy.value = false;
  }
}
function save() {
  const {
    id,
    name,
    description,
    transport,
    enabled,
    url,
    headers,
    command,
    env,
    args,
  } = form.value;
  return change(id, id ? "PATCH" : "POST", {
    name,
    description,
    transport,
    enabled,
    ...(transport === "http"
      ? { url, headers: parse(headers), args: [], env: {} }
      : {
          command,
          args: args.split("\n").filter(Boolean),
          env: parse(env),
          headers: {},
        }),
  });
}
async function remove(s: Server) {
  if (
    await confirmAction(
      tr("deleteTitle"),
      t("mcpServers.deleteDescription", { name: s.name }),
    )
  )
    await change(s.id, "DELETE");
}
</script>
<template>
  <section class="mx-auto max-w-[960px]">
    <header class="toolbar">
      <h1 class="heading flex-1">{{ t("admin.mcpServicesTitle") }}</h1>
      <button class="btn solid" @click="show()">
        <Plus />{{ tr("addServer") }}
      </button>
    </header>
    <p class="muted mt-2">{{ t("admin.mcpServicesDescription") }}</p>
    <p class="muted mt-2 mb-6">{{ tr("workspaceHint") }}</p>
    <State :loading="loading" :error="error" @retry="load"
      ><div class="panel">
        <h2 v-if="data.servers.length" class="panel-title">
          {{ tr("serverList") }}
        </h2>
        <div v-if="!data.servers.length" class="py-14 text-center">
          <Plug class="mx-auto mb-4" /><strong>{{ tr("emptyTitle") }}</strong>
          <p class="muted mt-2 mb-4">{{ tr("emptyDescription") }}</p>
          <button class="btn" @click="show()">
            <Plus />{{ tr("addServer") }}
          </button>
        </div>
        <div v-for="s in data.servers" class="row" :key="s.id">
          <Plug :size="18" />
          <div class="min-w-0 flex-1">
            <strong>{{ s.name }}</strong>
            <span class="badge">{{ s.transport }}</span>
            <p class="muted truncate">{{ s.url || s.command }}</p>
          </div>
          <ElSwitch
            :model-value="s.enabled"
            :disabled="busy"
            @change="(enabled) => change(s.id, 'PATCH', { enabled })"
          /><button class="icon" @click="show(s)"><Pencil /></button
          ><button class="icon" @click="remove(s)"><Trash2 /></button>
        </div></div
    ></State>
    <ElDialog
      v-model="editing"
      width="512"
      class="mcp-dialog"
      @opened="(form.id ? descriptionInput : nameInput)?.focus()"
      @closed="form = blank()"
      :title="tr(form.id ? 'editTitle' : 'createTitle')"
    >
      <p class="dialog-description">{{ tr("dialogDescription") }}</p>
      <form class="flex min-h-0 flex-col gap-4" @submit.prevent="save">
        <div class="min-h-0 space-y-4 overflow-y-auto">
          <label class="label"
            >{{ tr("fieldName")
            }}<input
              class="field"
              ref="nameInput"
              :disabled="!!form.id"
              v-model.trim="form.name"
              required
              pattern="[a-z0-9][a-z0-9\x2D]{0,63}"
              :placeholder="tr('fieldNamePlaceholder')"
          /></label>
          <label class="label"
            >{{ tr("fieldDescription")
            }}<input
              class="field"
              ref="descriptionInput"
              v-model.trim="form.description"
              :placeholder="tr('fieldDescriptionPlaceholder')"
          /></label>
          <fieldset>
            <legend class="mb-2 font-medium">{{ tr("fieldTransport") }}</legend>
            <div class="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                v-for="v in ['Stdio', 'Http']"
                :key="v"
                class="flex min-h-20 w-full flex-col items-start rounded-xl border px-4 py-3 text-left transition-colors"
                :aria-pressed="form.transport === v.toLowerCase()"
                :class="
                  form.transport === v.toLowerCase()
                    ? 'border-primary/60 bg-primary/5'
                    : 'bg-card hover:bg-muted/45'
                "
                @click="form.transport = v.toLowerCase()"
              >
                <span class="flex items-center gap-2 text-sm font-medium">
                  <component
                    :is="v === 'Http' ? Globe : Terminal"
                    :size="16"
                    aria-hidden="true"
                  />
                  {{ tr("transport" + v + "Title") }}
                </span>
                <span class="mt-1 text-xs text-muted-foreground">{{
                  tr("transport" + v + "Description")
                }}</span>
              </button>
            </div>
          </fieldset>
          <template v-if="form.transport === 'http'"
            ><label class="label"
              >{{ tr("fieldUrl")
              }}<input
                class="field"
                v-model.trim="form.url"
                :placeholder="tr('fieldUrlPlaceholder')"
                required
                type="url"
            /></label>
            <label class="label"
              >{{ tr("fieldHeaders")
              }}<textarea
                v-model="form.headers"
                class="field"
                :placeholder="tr('fieldHeadersPlaceholder')"
              /></label
          ></template>
          <template v-else
            ><label class="label"
              >{{ tr("fieldCommand")
              }}<input
                class="field"
                v-model.trim="form.command"
                :placeholder="tr('fieldCommandPlaceholder')"
                required
            /></label>
            <label class="label"
              >{{ tr("fieldArgs")
              }}<textarea
                v-model="form.args"
                class="field"
                :placeholder="tr('fieldArgsPlaceholder')"
              />
            </label>
            <label class="label"
              >{{ tr("fieldEnv")
              }}<textarea
                v-model="form.env"
                class="field"
                :placeholder="tr('fieldEnvPlaceholder')"
              /></label
          ></template>
          <label
            class="flex items-center justify-between gap-3 rounded-lg border p-3"
          >
            <span
              >{{ tr("fieldEnabled")
              }}<small class="mt-1 block text-xs text-muted-foreground">{{
                tr("fieldEnabledHint")
              }}</small></span
            ><ElSwitch v-model="form.enabled"
          /></label>
        </div>
        <div class="dialog-actions shrink-0 border-t pt-4">
          <button type="button" class="btn" @click="editing = false">
            {{ t("common.cancel") }}
          </button>
          <button class="btn solid" :disabled="busy">
            {{ tr(form.id ? "submitSave" : "submitCreate") }}
          </button>
        </div>
      </form></ElDialog
    >
  </section>
</template>

<style>
.el-overlay .el-dialog.mcp-dialog {
  max-height: 85dvh;
}
.mcp-dialog .label,
.mcp-dialog legend {
  line-height: 14px;
}
.mcp-dialog .field {
  line-height: 20px;
}
.mcp-dialog textarea.field {
  min-height: 64px;
  max-height: 160px;
  resize: none;
}
</style>
