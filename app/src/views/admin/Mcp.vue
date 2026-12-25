<script setup lang="ts">
import { ref } from "vue";
import { ElSwitch, ElDialog } from "element-plus";
import { Plus, Pencil, Trash2, Plug } from "lucide-vue-next";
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
  transport: "http",
  headers: "",
  env: "",
  enabled: true,
});
const form = ref(blank());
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
    <p class="muted mt-2 mb-6">{{ t("admin.mcpServicesDescription") }}</p>
    <State :loading="loading" :error="error" @retry="load"
      ><div class="panel">
        <h2 v-if="data.servers.length" class="panel-title">
          {{ tr("serverList") }}
        </h2>
        <div v-if="!data.servers.length" class="py-24 text-center">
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
      @closed="form = blank()"
      :title="tr(form.id ? 'editTitle' : 'createTitle')"
    >
      <form class="grid gap-4" @submit.prevent="save">
        <label class="label"
          >{{ tr("fieldName")
          }}<input
            class="field"
            v-model.trim="form.name"
            required
            pattern="[a-z0-9][a-z0-9\x2D]{0,63}"
            :placeholder="tr('fieldNamePlaceholder')"
        /></label>
        <label class="label"
          >{{ tr("fieldDescription")
          }}<input class="field" v-model.trim="form.description"
        /></label>
        <label class="label"
          >{{ tr("fieldTransport")
          }}<select class="field" v-model="form.transport">
            <option value="http">{{ tr("transportHttp") }}</option>
            <option value="stdio">{{ tr("transportStdio") }}</option>
          </select></label
        >
        <template v-if="form.transport === 'http'"
          ><label class="label"
            >{{ tr("fieldUrl")
            }}<input class="field" v-model.trim="form.url" required type="url"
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
            }}<input class="field" v-model.trim="form.command" required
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
          ><input type="checkbox" v-model="form.enabled" />
          {{ tr("fieldEnabled") }}</label
        >
        <button class="btn solid" :disabled="busy">
          {{ tr(form.id ? "submitSave" : "submitCreate") }}
        </button>
      </form></ElDialog
    >
  </section>
</template>
