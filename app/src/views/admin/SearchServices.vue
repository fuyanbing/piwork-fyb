<script setup lang="ts">
import { ref } from "vue";
import { ElDialog, ElMessage } from "element-plus";
import { Globe } from "lucide-vue-next";
import { t } from "../../i18n";
import { request, useResource } from "../../composables/actions";
import State from "../../components/State.vue";
type Channel = {
  id: string;
  name: string;
  enabled: boolean;
  revision: number;
  valid: boolean;
  credential: { status: string };
  diagnostic: { status: string };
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
const selected = ref<Channel>(),
  key = ref(""),
  clear = ref(false),
  busy = ref(false);
const tr = (k: string) => t("admin.webSearch." + k);
async function save(enable = false, test = false) {
  const channel = selected.value;
  if (!channel || busy.value) return;
  busy.value = true;
  try {
    const current = data.value.policy || {
      enabled: false,
      primaryChannelId: null,
    };
    const settings = enable
      ? { enabled: true, primaryChannelId: channel.id }
      : current.primaryChannelId === channel.id &&
          (!channel.enabled || clear.value)
        ? { enabled: false, primaryChannelId: null }
        : current;
    const result = await request<Settings>(api, "PATCH", {
      expectedRevision: data.value.revision,
      settings,
      channels: [
        {
          id: channel.id,
          credential: clear.value
            ? { action: "clear" }
            : key.value
              ? { action: "replace", apiKey: key.value }
              : { action: "keep" },
          credentialSource: "dedicated",
          enabled: enable || channel.enabled,
          publicConfig: {},
        },
      ],
    });
    data.value = result;
    selected.value = undefined;
    key.value = "";
    if (test) {
      const revision = result.channels.find(
        (c) => c.id === channel.id,
      )?.revision;
      const out = await request<{
        applied: boolean;
        status: string;
        durationMs: number;
        errorCode: string;
      }>(api + "/channels/" + channel.id + "/test", "POST", {
        expectedRevision: revision,
      });
      const msg = t(
        "admin.webSearch.testResult." + (out.applied ? out.status : "stale"),
        { duration: out.durationMs, reason: out.errorCode || "" },
      );
      if (out.applied && out.status === "passed") ElMessage.success(msg);
      else ElMessage.warning(msg);
      await load();
    } else ElMessage.success(tr("saved"));
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="panel">
    <h2 class="panel-title">{{ t("piPackages.searchServicesTitle") }}</h2>
    <State :loading="loading" :error="error" @retry="load"
      ><div v-for="c in data.channels" :key="c.id" class="row">
        <Globe :size="18" /><strong class="mr-auto">{{ c.name }}</strong>
        <span
          v-if="data.policy?.enabled && data.policy.primaryChannelId === c.id"
          class="badge text-link"
          >{{ tr("serviceState.active") }}</span><span>{{
          tr(c.valid ? "serviceState.configured" : "serviceState.unconfigured")
        }}</span>
        <button
          class="btn"
          @click="
            selected = { ...c };
            clear = false;
            key = '';
          "
        >
          {{ t("piPackages.configureSearch") }}
        </button>
      </div></State
    >
  </section>
  <ElDialog
    width="512"
    :model-value="!!selected"
    :title="t('admin.webSearch.configureTitle', { name: selected?.name || '' })"
    @close="
      selected = undefined;
      key = '';
    "
  >
    <form v-if="selected" class="grid gap-4" @submit.prevent="save()">
      <label class="label"
        >{{ tr("apiKey")
        }}<input
          type="password"
          autocomplete="off"
          class="field"
          :disabled="clear"
          v-model.trim="key"
          :placeholder="
            tr(
              selected.credential.status === 'configured'
                ? 'apiKeyKeep'
                : 'apiKeyNew',
            )
          "
      /></label>
      <label
        ><input type="checkbox" v-model="selected.enabled" />
        {{ tr("enableService") }}</label
      >
      <label v-if="selected.credential.status !== 'missing'"
        ><input type="checkbox" v-model="clear" />
        {{ tr("clearCredential") }}</label
      >
      <p class="muted">{{ tr("testActionHint") }}</p>
      <div class="toolbar">
        <button class="btn" :disabled="busy">{{ tr("save") }}</button><button
          type="button"
          class="btn"
          :disabled="busy || clear"
          @click="save(false, true)"
        >
          {{ tr("saveAndTest") }}</button
        ><button
          type="button"
          class="btn solid"
          :disabled="busy || clear"
          @click="save(true)"
        >
          {{ tr("saveAndEnable") }}
        </button>
      </div>
    </form>
  </ElDialog>
</template>
