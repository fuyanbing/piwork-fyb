<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import { t } from "../../i18n";
import State from "../../components/State.vue";
import { useResource, request } from "../../composables/actions";
const path = "/api/admin/sandbox-settings";
const { data, error, loading, load } = useResource(() => path, {
  provider: "",
  routing: "",
  inferenceConfigured: false,
  resource: { cpuCores: 2, memoryMB: 2048 },
});
const tr = (key: string) => t("admin.sandboxSettings." + key);
const busy = ref(false);
const lastSaved = ref("");
watch(data, (value) => {
  lastSaved.value = JSON.stringify(value.resource);
});
const unchanged = computed(
  () => JSON.stringify(data.value.resource) === lastSaved.value,
);
async function save() {
  busy.value = true;
  try {
    await request(path, "PATCH", data.value.resource);
    ElMessage.success(tr("saved"));
    await load();
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="mx-auto max-w-[960px]">
    <h1 class="heading">{{ tr("title") }}</h1>
    <p class="muted mt-2 mb-7">{{ tr("description") }}</p>
    <State :loading="loading" :error="error" @retry="load">
      <div class="panel">
        <h2 class="px-6 pt-5 text-base font-semibold">
          {{ tr("deployment") }}
        </h2>
        <p class="muted px-6 py-4">{{ tr("deploymentNote") }}</p>
        <div class="toolbar px-6 pb-5 text-xs">
          <strong>{{ data.provider || tr("disabled") }}</strong><span
            >{{ tr("routing") }} · {{ data.routing }}</span
          ><span
            >{{ tr("proxy") }} ·
            {{
              tr(data.inferenceConfigured ? "configured" : "notConfigured")
            }}</span
          >
        </div>
      </div>
      <section class="panel mt-5">
        <h2 class="px-6 pt-5 text-base font-semibold">{{ tr("limits") }}</h2>
        <form class="grid gap-5 p-5" @submit.prevent="save">
          <p>{{ tr("limitsNote") }}</p>
          <div class="toolbar order-last">
            <button
              type="button"
              class="btn"
              @click="data.resource = { cpuCores: 1, memoryMB: 768 }"
            >
              {{ tr("lightPreset") }}
            </button>
            <button
              type="button"
              class="btn"
              @click="data.resource = { cpuCores: 2, memoryMB: 2048 }"
            >
              {{ tr("defaultPreset") }}
            </button>
          </div>
          <div class="grid gap-5">
            <label class="label"
              >{{ tr("cpu")
              }}<input
                class="field"
                type="number"
                required
                v-model.number="data.resource.cpuCores"
                min="0.25"
                max="32"
                step="0.25"
              />{{ tr("cpuHint") }}</label
            >
            <label class="label"
              >{{ tr("memory")
              }}<input
                class="field"
                type="number"
                required
                v-model.number="data.resource.memoryMB"
                min="512"
                max="32768"
                step="128"
              />{{ tr("memoryHint") }}</label
            >
          </div>
          <p class="muted">{{ tr("safetyNote") }}</p>
          <button
            class="btn solid justify-self-start"
            :disabled="busy || unchanged"
          >
            {{ tr("save") }}
          </button>
        </form>
      </section>
    </State>
  </section>
</template>
