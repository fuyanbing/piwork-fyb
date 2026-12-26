<script setup lang="ts">
import { computed, ref } from "vue";
import { ElDialog, ElMessage, ElSwitch } from "element-plus";
import {
  BrainCircuit,
  Check,
  Eye,
  EyeOff,
  Settings2,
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
const showKey = ref(false);
const customDisabled = computed(
  () =>
    busy.value ||
    !form.value.endpoint ||
    !form.value.apiKey ||
    !form.value.modelId,
);
const defaultProvider = computed(
  () =>
    data.value.installed.find(
      (p) => p.defaultModelId && p.credentialsConfigured,
    ) ?? data.value.installed.find((p) => p.credentialsConfigured),
);
const windows = ref<Record<string, number>>({});
const editingWindow = ref("");
const invalidWindow = computed(() =>
  Object.values(windows.value).some(
    (v) => !Number.isInteger(v) || v < 1 || v > 10000000,
  ),
);
function editWindow(model: Model) {
  if (editingWindow.value === model.modelId) {
    editingWindow.value = "";
    return;
  }
  windows.value[model.modelId] ??= model.properties.contextSize || 128000;
  editingWindow.value = model.modelId;
}
function tags(models: Model[]) {
  return ["llm", "vision", "toolCall"]
    .filter((k) =>
      models.some((m) => (k === "llm" ? m.modelType === k : m.features?.[k])),
    )
    .map((k) => t("modelPlugins." + (k === "toolCall" ? "tools" : k)));
}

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
  windows.value = {};
  editingWindow.value = "";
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
    ...(Object.keys(windows.value).length
      ? { contextWindows: windows.value }
      : {}),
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
    </header>
    <p class="muted mt-2 mb-4">{{ t("modelPlugins.pageDescription") }}</p>
    <button class="btn solid mb-7 rounded-md!" @click="custom = true">
      {{ t("modelPlugins.customAdd") }}
    </button>

    <State :loading="loading" :error="error" @retry="load">
      <section class="panel rounded-2xl!">
        <h2 class="panel-title py-4">
          {{
            t("modelPlugins.installedProviders", {
              count: data.installed.length,
            })
          }}
          <button
            class="btn min-h-8!"
            :disabled="!defaultProvider || busy"
            @click="defaultProvider && configure(defaultProvider)"
          >
            <Settings2 />{{ t("modelPlugins.defaultModel") }}
          </button>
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
              <img class="size-10 rounded-xl" :src="image(p)" alt="" />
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
              type="search"
              :aria-label="t('admin.searchProviders')"
              :placeholder="t('admin.searchProviderNameOrDescription')"
          /></label>
        </header>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <article
            class="panel flex min-h-48 flex-col p-4 rounded-xl! bg-background hover:border-[var(--hairline-strong)]"
            v-for="p in providers"
            :key="p.packageId"
          >
            <div class="flex items-start gap-3">
              <img class="size-10 rounded-xl" alt="" :src="image(p)" />
              <div>
                <h3 class="font-medium">{{ p.name }}</h3>
                <small class="mt-0.5 block text-xs text-muted-foreground"
                  >v{{ p.version }} ·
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
                <Check v-if="p.installed" />{{
                  t(p.installed ? "skills.installed" : "skills.install")
                }}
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
      <template v-if="installing">
        <p class="dialog-description">
          {{ installing.name }} {{ installing.version }} ·
          {{
            t("modelPlugins.modelCount", { count: installing.models.length })
          }}
        </p>
        <div class="grid gap-5 py-2">
          <div class="flex items-start gap-3 rounded-xl border bg-muted/25 p-4">
            <img
              :src="image(installing)"
              class="size-11 shrink-0 rounded-xl"
              alt=""
            />
            <div class="min-w-0">
              <p class="font-medium">{{ installing.name }}</p>
              <p class="muted mt-1">{{ installing.description }}</p>
              <div class="toolbar mt-3">
                <span
                  v-for="tag in tags(installing.models)"
                  :key="tag"
                  class="badge"
                  >{{ tag }}</span
                >
              </div>
            </div>
          </div>
          <p class="muted rounded-xl border bg-muted/25 px-4 py-3 leading-6">
            {{ t("modelPlugins.installDescription") }}
          </p>
          <p class="text-xs text-muted-foreground">
            {{ t("modelPlugins.networkAccess") }}
            {{ installing.networkHosts?.join(", ") }}
          </p>
        </div></template
      >
      <template #footer>
        <button class="btn" :disabled="busy" @click="installing = undefined">
          {{ t("common.cancel") }}
        </button>
        <button class="btn solid" :disabled="busy" @click="install">
          {{
            t(busy ? "modelPlugins.installing" : "modelPlugins.installProvider")
          }}
        </button>
      </template>
    </ElDialog>
    <ElDialog
      :model-value="!!editing"
      width="960"
      class="credentials"
      :close-on-click-modal="!busy"
      :close-on-press-escape="!busy"
      :show-close="!busy"
      :title="editing?.name"
      @close="
        editing = undefined;
        credentials = {};
      "
      destroy-on-close
    >
      <form
        v-if="editing"
        @submit.prevent="save"
        class="flex min-h-0 flex-1 flex-col"
      >
        <p class="muted border-b px-6 pb-5">
          {{
            t(
              editing.credentialsConfigured
                ? "modelPlugins.configuredDescription"
                : "modelPlugins.unconfiguredDescription",
            )
          }}
        </p>
        <div
          class="grid min-h-0 flex-1 gap-6 overflow-auto p-6 md:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] md:overflow-hidden"
        >
          <section class="grid content-start gap-4 md:overflow-auto md:pr-2">
            <h3 class="font-medium">
              {{
                t(
                  editing.credentialsConfigured
                    ? "modelPlugins.rotateApiKey"
                    : "modelPlugins.addApiKey",
                )
              }}
            </h3>
            <p v-if="!editing.credentialReadable" class="error">
              {{ t("modelPlugins.credentialsUnreadableHint") }}
            </p>
            <p class="muted text-xs">
              {{
                t(
                  editing.credentialsConfigured
                    ? "modelPlugins.keepCurrentApiKey"
                    : "modelPlugins.apiEndpointProvided",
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
          </section>
          <section class="flex min-h-0 min-w-0 flex-col max-md:max-h-[44dvh]">
            <h3 class="mb-3 font-medium">
              {{ t("modelPlugins.modelCatalog") }}
            </h3>
            <p v-if="invalidWindow" class="error" role="alert">
              {{ t("modelPlugins.invalidContextWindow") }}
            </p>
            <ul class="min-h-0 flex-1 overflow-y-auto rounded-xl border">
              <li
                v-for="model in editing.models"
                :key="model.modelId"
                class="group flex items-center gap-3 border-b px-4 py-3 last:border-0"
              >
                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium">
                    {{ localize(model.label) || model.modelId }}
                  </p>
                  <p class="truncate text-xs text-muted-foreground">
                    {{ model.modelId }}
                    <template v-if="model.properties.contextSize"
                      >·
                      {{
                        (
                          windows[model.modelId] ?? model.properties.contextSize
                        ).toLocaleString()
                      }}
                      {{ t("modelPlugins.context") }}</template
                    >
                  </p>
                  <label
                    v-if="editingWindow === model.modelId"
                    class="label mt-3"
                    >{{ t("modelPlugins.customContext")
                    }}<input
                      type="number"
                      class="field"
                      min="1"
                      max="10000000"
                      required
                      v-model.number="windows[model.modelId]"
                  /></label>
                </div>
                <button
                  v-if="model.modelType === 'llm'"
                  type="button"
                  class="icon md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                  :aria-label="
                    t('modelPlugins.editContextWindow', {
                      model: model.modelId,
                    })
                  "
                  @click="editWindow(model)"
                >
                  <Pencil />
                </button>
              </li>
            </ul>
          </section>
        </div>
        <div class="dialog-actions border-t px-6 py-4">
          <button
            type="button"
            class="btn"
            @click="editing = undefined"
            :disabled="busy"
          >
            {{ t("common.cancel") }}
          </button>
          <button class="btn solid" :disabled="busy || invalidWindow">
            {{
              t(busy ? "common.loading" : "modelPlugins.validateAndSaveApiKey")
            }}
          </button>
        </div>
      </form></ElDialog
    >
    <ElDialog
      v-model="custom"
      class="custom-model"
      :close-on-press-escape="!busy"
      :show-close="!busy"
      width="672"
      :close-on-click-modal="!busy"
      :title="t('modelPlugins.customAdd')"
      @closed="
        form = customDefaults();
        showKey = false;
      "
      destroy-on-close
    >
      <p class="dialog-description">
        {{ t("modelPlugins.customDescription") }}
      </p>
      <form @submit.prevent="add(false)" class="flex min-h-0 flex-col">
        <div class="grid gap-6 overflow-auto px-6 pb-6">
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
              :placeholder="
                form.api === 'anthropic-messages'
                  ? 'https://api.example.com'
                  : 'https://api.example.com/v1'
              "
            />
            <small class="text-xs font-normal text-muted-foreground">{{
              t(
                form.api === "anthropic-messages"
                  ? "modelPlugins.customAnthropicEndpointHint"
                  : "modelPlugins.customEndpointHint",
              )
            }}</small></label
          >
          <div class="label">
            <label for="custom-key">{{ t("modelPlugins.customApiKey") }}</label>
            <div class="flex gap-2">
              <span class="relative min-w-0 flex-1"
                ><input
                  id="custom-key"
                  class="field pr-10!"
                  autocomplete="off"
                  :type="showKey ? 'text' : 'password'"
                  required
                  v-model.trim="form.apiKey" />
                <button
                  type="button"
                  class="icon absolute right-1 top-0.5"
                  :aria-label="
                    t(
                      showKey
                        ? 'modelPlugins.customHideKey'
                        : 'modelPlugins.customShowKey',
                    )
                  "
                  @click="showKey = !showKey"
                >
                  <EyeOff v-if="showKey" /><Eye v-else /></button></span
              ><button
                class="btn"
                type="button"
                :disabled="customDisabled"
                @click="add(true)"
              >
                {{ t("modelPlugins.customTest") }}
              </button>
            </div>
          </div>
          <label class="label"
            >{{ t("modelPlugins.customModelId")
            }}<input
              class="field"
              required
              v-model.trim="form.modelId"
              :placeholder="t('modelPlugins.customModelPlaceholder')"
          /></label>
          <fieldset class="grid gap-4">
            <legend class="mb-3 text-sm font-medium">
              {{ t("modelPlugins.customAdvanced") }}
            </legend>
            <div class="toolbar gap-5">
              <label class="flex items-center gap-2"
                ><ElSwitch
                  class="capability-switch"
                  v-model="form.toolCall"
                />{{ t("modelPlugins.tools") }}</label
              >
              <label class="flex items-center gap-2"
                ><ElSwitch class="capability-switch" v-model="form.vision" />{{
                  t("modelPlugins.vision")
                }}</label
              >
              <label class="flex items-center gap-2"
                ><ElSwitch
                  class="capability-switch"
                  v-model="form.reasoning"
                />{{ t("modelPlugins.reasoning") }}</label
              >
            </div>
            <div class="grid sm:grid-cols-2 gap-4">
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
            <p class="text-muted-foreground text-xs">
              {{ t("modelPlugins.customLimitsHint") }}
            </p>
          </fieldset>
        </div>
        <div class="dialog-actions border-t px-6 py-4">
          <button
            type="button"
            class="btn"
            @click="custom = false"
            :disabled="busy"
          >
            {{ t("common.cancel") }}
          </button>
          <button class="btn solid" :disabled="customDisabled">
            {{ t("admin.save") }}
          </button>
        </div>
      </form>
    </ElDialog>
  </section>
</template>

<style>
.custom-model .el-switch.capability-switch {
  height: 20px;
}
.el-dialog.custom-model .label {
  line-height: 14px;
}

.el-overlay .el-dialog.custom-model {
  display: flex;
  flex-direction: column;
  padding: 0;
  max-height: min(90dvh, calc(100dvh - 32px));
  overflow: hidden;
}
.el-overlay .custom-model .el-dialog__header {
  padding: 24px 56px 8px 24px;
}
.custom-model .el-dialog__body {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.custom-model .dialog-description {
  padding: 0 24px 16px;
  margin: 0;
}

.el-overlay .el-dialog.credentials {
  height: min(88dvh, 800px);
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}
.el-overlay .credentials .el-dialog__header {
  padding: 20px 56px 8px 24px;
}
.credentials .el-dialog__body {
  display: flex;
  flex: 1;
  min-height: 0;
}
</style>
