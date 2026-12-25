<script setup lang="ts">
import { computed, ref } from "vue";
import { ElDialog, ElMessage, ElSwitch } from "element-plus";
import {
  BrainCircuit,
  Plus,
  RefreshCw,
  Trash2,
  Search,
  Pencil,
  Star,
  KeyRound,
} from "lucide-vue-next";
import { t, localize } from "../../i18n";
import {
  request,
  useResource,
  confirmAction,
  inputName,
} from "../../composables/actions";
import State from "../../components/State.vue";
type Label = Record<string, string>;
type Credential = {
  type: string;
  variable: string;
  label: Label;
  required: boolean;
  placeholder?: Label;
  default?: string;
};
type Model = {
  modelId: string;
  label: Label;
  modelType: string;
  features: Record<string, boolean>;
  properties: { contextSize?: number };
};
type Base = {
  name: string;
  providerKey: string;
  packageId: string;
  version: string;
  description: string;
  defaultBaseUrl?: string;
  credentialFields: Credential[];
  models: Model[];
};
type Available = Base & { networkHosts: string[]; installed: boolean };
type Installed = Base & {
  id: string;
  api?: string;
  enabled: boolean;
  enabledModels: string[];
  credentialsConfigured: boolean;
  credentialReadable: boolean;
  defaultModelId: string | null;
  healthStatus: string;
  credentialSummary: Record<string, string>;
};
const path = "/api/admin/model-plugins";
const { data, loading, error, load } = useResource<{
  installed: Installed[];
  available: Available[];
}>(() => path, { installed: [], available: [] });
const query = ref(""),
  busy = ref(false),
  installing = ref<Available>(),
  editing = ref<Installed>();
const credentials = ref<Record<string, string>>({}),
  custom = ref(false),
  expanded = ref(""),
  protocol = ref("");
const providers = computed(() =>
  data.value.available.filter((p) =>
    [p.name, p.description, p.providerKey]
      .join(" ")
      .toLowerCase()
      .includes(query.value.toLowerCase()),
  ),
);
const apiTypes = {
  "openai-completions": "customApiChat",
  "anthropic-messages": "customApiAnthropic",
  "openai-responses": "customApiResponses",
};
const customDefaults = () => ({
  api: "openai-completions",
  apiKey: "",
  endpoint: "",
  modelId: "",
  contextWindow: 128000,
  maxTokens: 8192,
  vision: false,
  reasoning: false,
  toolCall: true,
});
const form = ref(customDefaults());
function image(p: Base) {
  return ["tongyi", "openrouter", "zhipuai", "deepseek"].includes(p.providerKey)
    ? "/images/model-providers/" + p.providerKey + ".svg"
    : "/piwork-logo.svg";
}
function features(model: Model) {
  return ["reasoning", "vision", "toolCall"]
    .filter((key) => model.features?.[key])
    .map((key) => t("modelPlugins." + (key === "toolCall" ? "tools" : key)))
    .join(" · ");
}
function configure(p: Installed) {
  credentials.value = Object.fromEntries(
    p.credentialFields.map((f) => [
      f.variable,
      f.type === "secret-input" || p.credentialsConfigured
        ? ""
        : f.default || "",
    ]),
  );
  protocol.value = p.api || "";
  editing.value = p;
}
async function change(method: string, suffix: string, body?: unknown) {
  if (busy.value) return;
  busy.value = true;
  try {
    const result = await request<{ id?: string }>(path + suffix, method, body);
    await load();
    return result;
  } finally {
    busy.value = false;
  }
}
async function install() {
  if (!installing.value || busy.value) return;
  const result = await change("POST", "", {
    packageId: installing.value.packageId,
  });
  if (!result) return;
  ElMessage.success(
    t("modelPlugins.providerInstalled", { name: installing.value.name }),
  );
  installing.value = undefined;
  const provider = data.value.installed.find((p) => p.id === result.id);
  if (provider) configure(provider);
}
async function remove(p: Installed) {
  if (
    !(await confirmAction(
      t("modelPlugins.uninstallProviderTitle"),
      t("modelPlugins.uninstallProviderDescription", { name: p.name }),
    ))
  )
    return;
  await change("DELETE", "/" + p.id);
}
async function patch(p: Installed, body: unknown) {
  if (busy.value) return;
  expanded.value = p.id;
  await change("PATCH", "/" + p.id, body);
}
async function toggle(p: Installed, id: string) {
  const enabled = p.enabledModels.includes(id);
  await patch(p, {
    enabledModels: enabled
      ? p.enabledModels.filter((m) => m !== id)
      : [...p.enabledModels, id],
    defaultModelId:
      enabled && p.defaultModelId === id
        ? null
        : p.defaultModelId || (!enabled ? id : null),
  });
}
async function context(p: Installed, m: Model) {
  const value = await inputName(
    t("modelPlugins.editContextWindow", { model: m.modelId }),
    String(m.properties.contextSize || 128000),
  );
  if (!value) return;
  const size = Number(value);
  if (!Number.isInteger(size) || size < 1 || size > 10000000) {
    ElMessage.error(t("modelPlugins.invalidContextWindow"));
    return;
  }
  await patch(p, { contextWindows: { [m.modelId]: size } });
}
async function save() {
  const p = editing.value;
  if (!p || busy.value) return;
  await patch(p, {
    credentials: credentials.value,
    ...(p.api && protocol.value !== p.api ? { api: protocol.value } : {}),
  });
  editing.value = undefined;
  credentials.value = {};
  ElMessage.success(t("modelPlugins.providerUpdated"));
}
async function add(testOnly: boolean) {
  if (busy.value) return;
  busy.value = true;
  try {
    await request(path + "/custom", "POST", { ...form.value, testOnly });
    ElMessage.success(
      t(testOnly ? "modelPlugins.customConnected" : "modelPlugins.customSaved"),
    );
    if (!testOnly) {
      form.value = customDefaults();
      custom.value = false;
      await load();
    }
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="mx-auto max-w-[960px]">
    <header class="toolbar">
      <h1 class="heading flex-1">{{ t("modelPlugins.modelProviders") }}</h1>
      <button class="btn" :title="t('dashboard.refresh')" @click="load">
        <RefreshCw />
      </button>
    </header>
    <p class="muted mt-2 mb-3">{{ t("modelPlugins.pageDescription") }}</p>
    <button class="btn solid mb-6" @click="custom = true">
      <Plus />{{ t("modelPlugins.customAdd") }}
    </button>

    <State :loading="loading" :error="error" @retry="load">
      <section class="panel rounded-2xl!">
        <h2 class="panel-title py-4">
          {{
            t("modelPlugins.installedProviders", {
              count: data.installed.length,
            })
          }}
        </h2>
        <div v-if="!data.installed.length" class="px-6 py-12 text-center">
          <BrainCircuit class="mx-auto size-7 text-muted-foreground" />
          <p class="mt-3 font-medium">
            {{ t("modelPlugins.noProvidersInstalled") }}
          </p>
          <p class="muted mt-1 text-xs">
            {{ t("modelPlugins.installFromCatalog") }}
          </p>
        </div>
        <article
          v-for="p in data.installed"
          :key="p.id"
          class="border-b last:border-none"
        >
          <div
            class="grid items-center gap-4 px-5 py-4 xl:grid-cols-[minmax(260px,1.4fr)_minmax(180px,.8fr)_auto]"
          >
            <div class="flex min-w-0 items-center gap-3">
              <img
                class="size-10 rounded-xl border p-1.5"
                :src="image(p)"
                alt=""
              />
              <div class="min-w-0">
                <strong>{{ p.name }}</strong>
                <span class="badge">{{ p.version }}</span>
                <p class="muted mt-1 truncate">{{ p.packageId }}</p>
              </div>
            </div>
            <div>
              <ElSwitch
                :model-value="p.enabled"
                :disabled="busy"
                :aria-label="p.name"
                @change="(enabled) => patch(p, { enabled })"
              />
              <p class="mt-1 text-xs text-muted-foreground">
                {{
                  t("modelPlugins.enabledModelCount", {
                    enabled: p.enabledModels.length,
                    total: p.models.length,
                  })
                }}
              </p>
            </div>
            <div class="toolbar">
              <div class="mr-1 text-xs">
                <p
                  :class="
                    p.credentialsConfigured && p.credentialReadable
                      ? 'text-green-600'
                      : 'text-amber-600'
                  "
                >
                  {{
                    t(
                      !p.credentialReadable
                        ? "modelPlugins.credentialsUnreadable"
                        : p.credentialsConfigured
                          ? "modelPlugins.healthy"
                          : "modelPlugins.apiKeyRequired",
                    )
                  }}
                </p>
                <p
                  class="text-muted-foreground"
                  v-if="!p.credentialsConfigured"
                >
                  {{ t("modelPlugins.modelsUnlockAfterSetup") }}
                </p>
              </div>
              <button
                class="btn"
                :class="!p.credentialsConfigured && 'solid'"
                :disabled="busy"
                @click="configure(p)"
              >
                <KeyRound />{{
                  t(
                    p.credentialsConfigured
                      ? "modelPlugins.configure"
                      : "modelPlugins.addApiKey",
                  )
                }}</button
              ><button
                class="icon"
                :title="t('modelPlugins.uninstall')"
                :disabled="busy"
                @click="remove(p)"
              >
                <Trash2 />
              </button>
            </div>
          </div>
          <details
            class="border-t bg-muted/20 px-5 py-3"
            :open="expanded === p.id"
          >
            <summary class="text-xs font-medium text-muted-foreground">
              {{ t("modelPlugins.pluginModels", { count: p.models.length }) }}
            </summary>
            <div class="panel mt-3">
              <div v-for="m in p.models" :key="m.modelId" class="row">
                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium">
                    {{ localize(m.label) || m.modelId }}
                  </p>
                  <p class="muted truncate text-xs">
                    {{ m.modelId }} · {{ features(m) }}
                  </p>
                </div>
                <button
                  class="btn border-0 text-xs"
                  v-if="m.modelType === 'llm'"
                  :disabled="busy"
                  @click="context(p, m)"
                >
                  {{ m.properties.contextSize?.toLocaleString() }} <Pencil />
                </button>
                <button
                  class="icon"
                  :class="p.defaultModelId === m.modelId && 'text-link!'"
                  :disabled="
                    busy || !p.enabled || !p.enabledModels.includes(m.modelId)
                  "
                  :title="t('modelPlugins.defaultModel')"
                  @click="patch(p, { defaultModelId: m.modelId })"
                >
                  <Star
                    :fill="
                      p.defaultModelId === m.modelId ? 'currentColor' : 'none'
                    "
                  />
                </button>
                <ElSwitch
                  :aria-label="t('modelPlugins.enableModel', { id: m.modelId })"
                  :model-value="p.enabledModels.includes(m.modelId)"
                  :disabled="
                    busy ||
                    !p.enabled ||
                    !p.credentialsConfigured ||
                    !p.credentialReadable
                  "
                  @change="toggle(p, m.modelId)"
                />
              </div>
            </div>
          </details>
        </article>
      </section>
      <section class="panel mt-5 rounded-2xl! p-5">
        <header class="toolbar">
          <h2 class="mr-auto text-base font-semibold">
            {{ t("modelPlugins.discoverProviders") }}
          </h2>
          <label class="field flex max-w-72 items-center gap-2"
            ><Search :size="16" /><input
              class="w-full outline-none"
              v-model="query"
              :placeholder="t('appSidebar.search')"
          /></label>
        </header>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <article
            class="panel flex min-h-48 flex-col p-4"
            v-for="p in providers"
            :key="p.packageId"
          >
            <div class="flex items-center gap-3">
              <img
                class="size-10 rounded-xl border p-1.5"
                alt=""
                :src="image(p)"
              />
              <div>
                <h3 class="font-medium">{{ p.name }}</h3>
                <small class="text-muted-foreground"
                  >{{ p.providerKey }} ·
                  {{
                    t("modelPlugins.modelCount", { count: p.models.length })
                  }}</small
                >
              </div>
            </div>
            <p class="muted mt-3 line-clamp-3">{{ p.description }}</p>
            <div class="mt-auto pt-4">
              <button
                class="btn w-full"
                :disabled="p.installed || busy"
                @click="installing = p"
              >
                {{ t(p.installed ? "skills.installed" : "skills.install") }}
              </button>
            </div>
          </article>
        </div>
      </section></State
    >
    <ElDialog
      :model-value="!!installing"
      :title="t('modelPlugins.installProviderTitle')"
      @close="installing = undefined"
      :close-on-click-modal="!busy"
      :show-close="!busy"
      :close-on-press-escape="!busy"
    >
      <template v-if="installing"
        ><strong>{{ installing.name }} · {{ installing.version }}</strong>
        <p class="muted my-4">{{ t("modelPlugins.installDescription") }}</p>
        <p>
          {{ t("modelPlugins.networkAccess") }}
          {{ installing.networkHosts?.join(", ") }}
        </p>
        <button class="btn solid mt-5 w-full" :disabled="busy" @click="install">
          {{
            t(busy ? "modelPlugins.installing" : "modelPlugins.installProvider")
          }}
        </button></template
      >
    </ElDialog>
    <ElDialog
      :model-value="!!editing"
      :title="editing?.name"
      @close="
        editing = undefined;
        credentials = {};
      "
      destroy-on-close
    >
      <form v-if="editing" @submit.prevent="save" class="grid gap-4">
        <p v-if="!editing.credentialReadable" class="error">
          {{ t("modelPlugins.credentialsUnreadableHint") }}
        </p>
        <p>
          {{
            t(
              editing.credentialsConfigured
                ? "modelPlugins.keepCurrentApiKey"
                : "modelPlugins.unconfiguredDescription",
            )
          }}
        </p>
        <label v-if="editing.api" class="label"
          >{{ t("modelPlugins.customApi")
          }}<select class="field" v-model="protocol">
            <option
              v-for="(key, value) in apiTypes"
              :key="value"
              :value="value"
            >
              {{ t("modelPlugins." + key) }}
            </option>
          </select></label
        >
        <p v-if="editing.defaultBaseUrl" class="muted">
          {{ t("modelPlugins.defaultApiEndpoint") }} ·
          {{ editing.defaultBaseUrl }}
        </p>
        <label
          v-for="f in editing.credentialFields"
          :key="f.variable"
          class="label"
          >{{ localize(f.label) }}
          <input
            class="field"
            autocomplete="off"
            v-model.trim="credentials[f.variable]"
            :type="f.type === 'secret-input' ? 'password' : 'text'"
            :placeholder="localize(f.placeholder)"
            :required="
              !editing.credentialReadable ||
              (f.required && !editing.credentialsConfigured)
            "
        /></label>
        <p class="muted">{{ t("modelPlugins.credentialsEncrypted") }}</p>
        <button class="btn solid" :disabled="busy">
          {{
            t(busy ? "common.loading" : "modelPlugins.validateAndSaveApiKey")
          }}
        </button>
      </form></ElDialog
    >
    <ElDialog
      v-model="custom"
      :title="t('modelPlugins.customAdd')"
      @closed="form = customDefaults()"
      destroy-on-close
    >
      <form @submit.prevent="add(false)" class="grid gap-4">
        <p class="muted">{{ t("modelPlugins.customDescription") }}</p>
        <label class="label"
          >{{ t("modelPlugins.customApi")
          }}<select class="field" v-model="form.api">
            <option
              v-for="(key, value) in apiTypes"
              :key="value"
              :value="value"
            >
              {{ t("modelPlugins." + key) }}
            </option>
          </select></label
        >
        <label class="label"
          >{{ t("modelPlugins.customEndpoint")
          }}<input
            class="field"
            type="url"
            required
            v-model.trim="form.endpoint"
        /></label>
        <label class="label"
          >{{ t("modelPlugins.customModelId")
          }}<input class="field" required v-model.trim="form.modelId"
        /></label>
        <label class="label"
          >{{ t("modelPlugins.customApiKey")
          }}<input
            class="field"
            autocomplete="off"
            type="password"
            required
            v-model.trim="form.apiKey"
        /></label>
        <details>
          <summary>{{ t("modelPlugins.customAdvanced") }}</summary>
          <div class="my-4 grid grid-cols-2 gap-3">
            <label class="label"
              >{{ t("modelPlugins.customContext")
              }}<input
                class="field"
                type="number"
                required
                min="1"
                max="10000000"
                v-model.number="form.contextWindow" /></label
            ><label class="label"
              >{{ t("modelPlugins.customOutput")
              }}<input
                class="field"
                type="number"
                min="1"
                required
                :max="form.contextWindow"
                v-model.number="form.maxTokens"
            /></label>
          </div>
          <div class="toolbar">
            <label
              ><input type="checkbox" v-model="form.vision" />
              {{ t("modelPlugins.vision") }}</label
            ><label
              ><input type="checkbox" v-model="form.toolCall" />
              {{ t("modelPlugins.tools") }}</label
            ><label
              ><input type="checkbox" v-model="form.reasoning" />
              {{ t("modelPlugins.reasoning") }}</label
            >
          </div>
        </details>
        <div class="toolbar justify-end">
          <button type="button" class="btn" :disabled="busy" @click="add(true)">
            {{ t("modelPlugins.customTest") }}</button><button
            class="btn solid"
            :disabled="busy"
          >
            {{ t("modelPlugins.saveConfiguration") }}
          </button>
        </div>
      </form>
    </ElDialog>
  </section>
</template>
