<script setup lang="ts">
import { ref, watch } from "vue";

import { useResource, request } from "../composables/actions";
import { t } from "../i18n";
import State from "./State.vue";
type Models = {
  enabledModelIds: string[];
  defaultModelId: string | null;
  allowSwitch: boolean;
};
type Quota = {
  daily: number | null;
  monthly: number | null;
  perRun: number | null;
  action: string;
};
type Policy = {
  catalog: { models: { name: string; id: string; provider: string }[] };
  role: { name: string; modelPolicy: Models | null; tokenPolicy: Quota | null };
  usage: { daily: number; monthly: number; missing: number };
};
const props = defineProps<{ id: string; mode: string }>(),
  emit = defineEmits<{ saved: [] }>();
const api = "/api/admin/roles/" + props.id + "/policies";
const { data, loading, error, load } = useResource<Policy | null>(
  () => api,
  null,
);
const models = ref<Models>({
  enabledModelIds: [],
  defaultModelId: null,
  allowSwitch: true,
});
const quota = ref<Quota>({
  daily: null,
  monthly: null,
  perRun: null,
  action: "block",
});
const configured = ref(false),
  limited = ref(false),
  busy = ref(false);
const limits = ["daily", "monthly", "perRun"] as const;
watch(data, (v) => {
  if (!v) return;
  configured.value = !!v.role.modelPolicy;
  limited.value = !!v.role.tokenPolicy;
  if (v.role.modelPolicy) models.value = v.role.modelPolicy;
  if (v.role.tokenPolicy) quota.value = v.role.tokenPolicy;
});
watch(
  () => [...models.value.enabledModelIds],
  (ids) => {
    if (!ids.includes(models.value.defaultModelId || ""))
      models.value.defaultModelId = ids[0] || null;
  },
);
async function save() {
  busy.value = true;
  try {
    for (const key of limits) if (!quota.value[key]) quota.value[key] = null;
    await request(
      api,
      "PUT",
      props.mode === "models"
        ? { modelPolicy: configured.value ? models.value : null }
        : { tokenPolicy: limited.value ? quota.value : null },
    );
    emit("saved");
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <State :loading="loading" :error="error" @retry="load">
    <form v-if="data" class="grid gap-4" @submit.prevent="save">
      <template v-if="mode === 'models'">
        <label class="toolbar font-semibold"
          ><input type="checkbox" v-model="configured" />{{
            t("roleWorkspace.models")
          }}</label
        >
        <p class="muted">{{ t("roleWorkspace.modelsHint") }}</p>
        <template v-if="configured"
          ><label
            ><input type="checkbox" v-model="models.allowSwitch" />
            {{ t("roleWorkspace.allowSwitch") }}</label
          >
          <div class="panel max-h-56 overflow-y-auto!">
            <div class="row" v-for="m in data.catalog.models" :key="m.id">
              <label class="flex-1"
                ><input
                  type="checkbox"
                  :value="m.id"
                  v-model="models.enabledModelIds"
                />
                {{ m.name }}</label
              ><label
                ><input
                  type="radio"
                  :disabled="!models.enabledModelIds.includes(m.id)"
                  :value="m.id"
                  v-model="models.defaultModelId"
                />
                {{ t("roleWorkspace.defaultModel") }}</label
              >
            </div>
            <p v-if="!data.catalog.models.length" class="muted p-4">
              {{ t("roleWorkspace.noModels") }}
            </p>
          </div>
        </template>
        <p class="muted">{{ t("roleWorkspace.modelRules") }}</p></template
      >
      <template v-else>
        <label class="toolbar font-semibold"
          ><input type="checkbox" v-model="limited" />{{
            t("roleWorkspace.quotaConfig")
          }}</label
        >
        <p class="muted">{{ t("roleWorkspace.usageRecorded", data.usage) }}</p>
        <template v-if="limited"
          ><div class="grid gap-3 sm:grid-cols-3">
            <label v-for="k in limits" :key="k" class="label"
              >{{ t("roleWorkspace." + k)
              }}<input
                class="field"
                type="number"
                min="1"
                max="1000000000000"
                v-model.number="quota[k]"
                :placeholder="t('roleWorkspace.unlimited')"
            /></label>
          </div>
          <select class="field" v-model="quota.action">
            <option value="block">{{ t("roleWorkspace.block") }}</option>
            <option value="warn">{{ t("roleWorkspace.warn") }}</option>
          </select></template
        >
        <p class="muted">{{ t("roleWorkspace.quotaRules") }}</p></template
      >
      <button class="btn solid justify-self-end" :disabled="busy">
        {{ t("common.saveChanges") }}
      </button>
    </form></State
  >
</template>
