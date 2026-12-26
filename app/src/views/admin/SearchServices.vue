<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElDialog, ElMessage, ElSwitch } from "element-plus";
import { ApiError } from "../../api/client";
import { Globe, ExternalLink, CircleCheck, CircleAlert } from "lucide-vue-next";
import { t, locale } from "../../i18n";
import { request, useResource } from "../../composables/actions";
import State from "../../components/State.vue";
import { isBuiltinSource } from "../../../../server/lib/pi-packages/sources";
const props = defineProps<{
  dialogOnly?: boolean;
  packages: {
    id: string;
    name: string;
    source: string;
    version: string;
    system: boolean;
  }[];
}>();
defineEmits<{ remove: [id: string] }>();
type Channel = {
  registrationUrl?: string;
  access?: string;
  capabilities?: {
    maxQueryLength: number;
    recency: string;
    hasPublishedDates: boolean;
  };
  piPackage?: { host: string; id: string };
  id: string;
  name: string;
  enabled: boolean;
  revision: number;
  valid: boolean;
  credential: { status: string };
  diagnostic?: {
    status: string;
    errorCode?: string | null;
    testedAt?: string | null;
  };
};
type Settings = {
  channels: Channel[];
  revision: number;
  policy: { enabled: boolean; primaryChannelId: string | null } | null;
};
const api = "/api/admin/search-settings";
const { data, loading, error, load } = useResource<Settings>(() => api, {
  channels: [],
  revision: 0,
  policy: null,
});
const keyInput = ref<HTMLInputElement>();
const selectedId = defineModel<string>("channelId");
const selected = computed(() =>
  data.value.channels.find((c) => c.id === selectedId.value),
);
const outcome = ref("");
const testing = ref(false);
const feedback = ref("");
const key = ref(""),
  clear = ref(false),
  busy = ref(false);
const tr = (k: string) => t("admin.webSearch." + k);
const primary = computed(() =>
  data.value.channels.find((c) => c.id === data.value.policy?.primaryChannelId),
);
const services = computed(() =>
  data.value.channels.map((c) => ({
    c,
    p: props.packages.find((p) => p.id === c.id || p.id === c.piPackage?.id),
  })),
);
const hint = computed(() => {
  if (loading.value) return tr("loading");
  if (!data.value.channels.length) return tr("noServices");
  if (!data.value.policy?.enabled) return tr("disabledHint");
  return primary.value?.valid
    ? t("admin.webSearch.headerActive", { name: primary.value.name })
    : tr("headerAttention");
});
function state(c: Channel) {
  if (data.value.policy?.enabled && primary.value?.id === c.id)
    return c.valid ? "active" : "attention";
  return c.credential.status === "configured" ? "configured" : "unconfigured";
}
async function switchSearch(enabled: boolean) {
  if (busy.value) return;
  const target =
    primary.value ??
    (enabled ? data.value.channels.find((c) => c.valid) : undefined);
  busy.value = true;
  try {
    data.value = await request<Settings>(api, "PATCH", {
      expectedRevision: data.value.revision,
      settings: {
        enabled,
        primaryChannelId:
          target?.id ??
          (enabled ? null : (data.value.policy?.primaryChannelId ?? null)),
      },
      channels:
        enabled && target && !target.enabled
          ? [
              {
                id: target.id,
                enabled: true,
                credential: { action: "keep" },
                credentialSource: "dedicated",
                publicConfig: {},
              },
            ]
          : [],
    });
  } catch (error) {
    await load();
    throw error;
  } finally {
    busy.value = false;
  }
}
const changed = computed(() => !!key.value || clear.value);
const active = computed(
  () => data.value.policy?.enabled && primary.value?.id === selectedId.value,
);
watch(selectedId, () => {
  key.value = "";
  clear.value = false;
  feedback.value = "";
  outcome.value = "";
});
watch(
  [key, clear],
  () => {
    feedback.value = "";
    outcome.value = "";
  },
  { flush: "sync" },
);
function reason(code?: string | null) {
  const id = "admin.webSearch.reason." + (code || "unknown");
  const value = t(id);
  return value === id ? tr("reason.unknown") : value;
}
const statusText = computed(() => {
  const channel = selected.value;
  if (!channel) return "";
  if (changed.value) return tr("pendingConfiguration");
  if (channel.access && channel.access !== "ready") return tr("pluginNotReady");
  if (channel.diagnostic?.status === "failed")
    return t("admin.webSearch.connectionFailed", {
      reason: reason(channel.diagnostic.errorCode),
    });
  if (channel.credential.status !== "configured") return tr("credentialNeeded");
  return tr(
    channel.diagnostic?.status === "passed"
      ? "connectionPassed"
      : channel.diagnostic?.status === "changed"
        ? "connectionChanged"
        : "connectionUntested",
  );
});
async function testConnection(channel: Channel) {
  testing.value = true;
  outcome.value = "";
  try {
    const result = await request<{
      applied: boolean;
      status: string;
      durationMs: number;
      errorCode: string | null;
    }>(api + "/channels/" + encodeURIComponent(channel.id) + "/test", "POST", {
      expectedRevision: channel.revision,
    });
    outcome.value = t(
      "admin.webSearch.testResult." +
        (result.applied ? result.status : "stale"),
      { duration: result.durationMs, reason: reason(result.errorCode) },
    );
    await load();
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 0;
    outcome.value = tr(
      "testResult." +
        (status === 409
          ? "conflict"
          : status === 429
            ? "rateLimited"
            : status === 404
              ? "unsaved"
              : "failedRequest"),
    );
  } finally {
    testing.value = false;
  }
}
async function save(intent: "save" | "enable" | "test") {
  const channel = selected.value;
  if (!channel || busy.value) return;
  busy.value = true;
  feedback.value = "";
  try {
    const enable = intent === "enable";
    if (changed.value || enable) {
      const settings = enable
        ? { enabled: true, primaryChannelId: channel.id }
        : (data.value.policy ?? { enabled: false, primaryChannelId: null });
      const updated = await request<Settings>(api, "PATCH", {
        expectedRevision: data.value.revision,
        settings,
        channels:
          changed.value || (enable && !channel.enabled)
            ? [
                {
                  id: channel.id,
                  enabled: enable || channel.enabled,
                  credential: key.value
                    ? { action: "replace", apiKey: key.value }
                    : clear.value
                      ? { action: "clear" }
                      : { action: "keep" },
                  credentialSource: "dedicated",
                  publicConfig: {},
                },
              ]
            : [],
      });
      data.value = updated;
      key.value = "";
      clear.value = false;
    }
    if (intent === "test") {
      if (selected.value) await testConnection(selected.value);
    } else {
      ElMessage.success(tr("saved"));
      selectedId.value = undefined;
    }
  } catch (e) {
    feedback.value = tr(
      e instanceof ApiError && e.status === 409
        ? "conflict"
        : e instanceof ApiError && e.status === 400
          ? "invalidInput"
          : "saveFailed",
    );
  } finally {
    busy.value = false;
  }
}
async function reload() {
  key.value = "";
  clear.value = false;
  feedback.value = "";
  outcome.value = "";
  await load();
}
</script>
<template>
  <template v-if="!dialogOnly">
    <section
      class="panel mb-6 flex flex-wrap items-center justify-between gap-4 p-4"
    >
      <div class="flex items-start gap-3">
        <Globe :size="20" class="mt-0.5 text-muted-foreground" />
        <div>
          <label class="font-medium" for="search-enabled">{{
            tr("title")
          }}</label>
          <p class="mt-1 text-xs leading-5 text-muted-foreground">
            {{ error ? tr("loadFailed") : hint }}
          </p>
        </div>
      </div>
      <ElSwitch
        id="search-enabled"
        :aria-label="tr('title')"
        :disabled="busy || loading || !!error || !services.length"
        :model-value="!!data.policy?.enabled"
        @change="(enabled) => switchSearch(!!enabled)"
      />
    </section>
    <section class="panel">
      <h2 class="border-b px-4 py-3 text-sm font-medium">
        {{ t("piPackages.searchServicesTitle") }}
      </h2>
      <State :loading="loading" :error="error" @retry="load">
        <p v-if="!services.length" class="muted px-6 py-12 text-center">
          {{ tr("noServices") }}
        </p>
        <div v-for="{ c, p } in services" :key="c.id" class="row py-4">
          <div class="min-w-0 flex-1 basis-52">
            <div class="toolbar">
              <span class="font-medium">{{ p?.name ?? c.name }}</span>
              <span
                v-if="p?.version"
                class="font-mono text-[13px] text-muted-foreground"
                >v{{ p.version }}</span
              >
              <span v-if="p && isBuiltinSource(p.source)" class="badge">{{
                t("piPackages.badgeBuiltin")
              }}</span>
              <span class="badge bg-transparent border"
                >{{ t("piPackages.searchBadge") }} ·
                {{ c.name.toUpperCase() }}</span
              >
              <span
                class="badge"
                :class="{
                  'text-destructive': state(c) === 'attention',
                  'text-link': state(c) === 'active',
                }"
                >{{ tr("serviceState." + state(c)) }}</span
              >
            </div>
            <p
              v-if="p"
              class="mt-1 truncate font-mono text-xs text-muted-foreground"
            >
              {{ p.source }}
            </p>
            <p
              v-if="p && isBuiltinSource(p.source)"
              class="mt-1 text-[13px] text-muted-foreground"
            >
              {{ t("piPackages.builtinNote") }}
            </p>
          </div>
          <button class="btn" :disabled="busy" @click="selectedId = c.id">
            {{ t("piPackages.configureSearch") }}
          </button>
          <button
            class="btn"
            v-if="p && !p.system"
            :disabled="busy"
            @click="$emit('remove', p.id)"
          >
            {{ t("piPackages.uninstall") }}
          </button>
        </div></State
      >
    </section>
  </template>
  <ElDialog
    width="512"
    :close-on-click-modal="!busy"
    :show-close="!busy"
    :close-on-press-escape="!busy"
    :model-value="!!selectedId"
    :title="
      selected
        ? t('admin.webSearch.configureTitle', { name: selected.name })
        : tr('title')
    "
    @opened="keyInput?.focus()"
    @close="selectedId = undefined"
  >
    <p class="dialog-description">
      {{
        selected?.piPackage
          ? t("admin.webSearch.packageHost", { host: selected.piPackage.host })
          : tr("configureDescription")
      }}
    </p>
    <div v-if="!selected" class="toolbar justify-between">
      {{
        tr(loading ? "loading" : error ? "loadFailed" : "serviceUnavailable")
      }}
      <button v-if="!loading" class="btn" @click="reload">
        {{ tr("reload") }}
      </button>
    </div>
    <form v-else class="grid gap-4" @submit.prevent="changed && save('save')">
      <label class="label gap-3!">
        {{ tr("apiKey") }}
        <input
          ref="keyInput"
          type="password"
          autocomplete="new-password"
          class="field"
          :disabled="busy"
          v-model.trim="key"
          @input="clear = false"
          :placeholder="
            tr(
              !clear && selected.credential.status === 'configured'
                ? 'apiKeyKeep'
                : 'apiKeyNew',
            )
          "
        />
        <span class="text-sm font-normal text-muted-foreground">{{
          tr(clear ? "clearCredentialHint" : "apiKeyHint")
        }}</span>
      </label>
      <a
        v-if="selected.registrationUrl?.startsWith('https://')"
        :href="selected.registrationUrl"
        class="inline-flex items-center gap-1 pt-1 text-xs underline underline-offset-4 text-muted-foreground"
        target="_blank"
        rel="noopener noreferrer"
        >{{ t("admin.webSearch.registerApiKey", { service: selected.name }) }}
        <ExternalLink :size="12"
      /></a>
      <details class="rounded-lg border px-3 py-2 text-xs">
        <summary class="font-medium py-1">{{ tr("serviceDetails") }}</summary>
        <div class="space-y-3 pt-3 text-muted-foreground">
          <p v-if="changed">{{ tr("capabilitiesAfterSave") }}</p>
          <ul
            v-else-if="selected.capabilities"
            class="list-disc space-y-1 pl-4 leading-5"
          >
            <li>
              {{
                t("admin.webSearch.capability.maxQueryLength", {
                  limit: selected.capabilities.maxQueryLength,
                })
              }}
            </li>
            <li>
              {{ tr("capability.recency." + selected.capabilities.recency) }}
            </li>
            <li>
              {{
                tr(
                  "capability.publishedDates." +
                    (selected.capabilities.hasPublishedDates ? "yes" : "no"),
                )
              }}
            </li>
          </ul>
          <button
            v-if="selected.credential.status === 'configured'"
            type="button"
            class="btn border-none"
            :disabled="busy"
            @click="
              key = '';
              clear = !clear;
            "
          >
            {{ tr(clear ? "undoClear" : "clearCredential") }}
          </button>
        </div>
      </details>
      <div class="toolbar justify-between rounded-lg bg-muted/40 p-3">
        <p
          class="flex items-start gap-2 text-xs leading-5 text-muted-foreground"
        >
          <CircleCheck
            v-if="!changed && selected.diagnostic?.status === 'passed'"
            class="mt-0.5 text-emerald-600"
            :size="16"
          /><CircleAlert v-else :size="16" class="mt-0.5" />
          {{ statusText }}
        </p>
        <button
          v-if="!changed && selected.revision > 0"
          type="button"
          class="btn text-xs min-h-8!"
          :disabled="busy"
          @click="save('test')"
        >
          {{ tr(testing ? "diagnostic.testing" : "test") }}
        </button>
      </div>
      <p v-if="outcome" role="status">{{ outcome }}</p>
      <p
        v-if="selected.diagnostic?.testedAt && !changed"
        class="text-xs text-muted-foreground"
      >
        {{
          t("admin.webSearch.lastTest", {
            time: new Intl.DateTimeFormat(locale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(selected.diagnostic.testedAt)),
          })
        }}
      </p>
      <p class="text-xs leading-5 text-muted-foreground">
        {{ tr("testActionHint") }}
      </p>
      <div v-if="feedback" class="toolbar justify-between" role="alert">
        {{ feedback
        }}<button type="button" class="btn" @click="reload">
          {{ tr("reload") }}
        </button>
      </div>
      <div class="toolbar justify-end">
        <button
          type="button"
          class="btn border-none"
          :disabled="busy"
          @click="selectedId = undefined"
        >
          {{ t("common.cancel") }}
        </button>
        <button v-if="changed" type="submit" class="btn solid" :disabled="busy">
          {{ tr("save") }}
        </button>
        <button
          v-if="!active"
          type="button"
          class="btn solid"
          :disabled="busy || clear"
          @click="save('enable')"
        >
          {{
            tr(
              data.policy?.enabled
                ? "switchToService"
                : changed
                  ? "saveAndEnable"
                  : "enableService",
            )
          }}
        </button>
        <button
          v-if="changed"
          type="button"
          class="btn"
          :disabled="busy || clear"
          @click="save('test')"
        >
          {{ tr("saveAndTest") }}
        </button>
      </div>
    </form>
  </ElDialog>
</template>
