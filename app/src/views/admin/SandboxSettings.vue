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
    <p class="muted mt-2 mb-5">{{ tr("description") }}</p>
    <State :loading="loading" :error="error" @retry="load">
      <div class="panel rounded-lg! shadow-sm">
        <h2
          class="px-6 pt-6 text-2xl font-semibold tracking-tight leading-none"
        >
          {{ tr("deployment") }}
        </h2>
        <p class="muted px-6 mt-1.5 mb-6">{{ tr("deploymentNote") }}</p>
        <div class="toolbar gap-3 px-6 pb-6 text-sm">
          <span class="badge">{{ data.provider || tr("disabled") }}</span><span
            >{{ tr("routing") }} · {{ data.routing }}</span
          ><span
            >{{ tr("proxy") }} ·
            {{
              tr(data.inferenceConfigured ? "configured" : "notConfigured")
            }}</span
          >
        </div>
      </div>
      <section class="panel rounded-lg! shadow-sm mt-5">
        <h2
          class="px-6 pt-6 text-2xl font-semibold tracking-tight leading-none"
        >
          {{ tr("limits") }}
        </h2>
        <p class="muted px-6 mt-1.5 mb-6">{{ tr("limitsNote") }}</p>
        <form class="grid gap-6 px-6 pb-6" @submit.prevent="save">
          <div class="grid gap-6">
            <label class="label gap-3 text-sm"
              >{{ tr("cpu")
              }}<input
                class="field rounded-md! py-[7px]"
                :disabled="busy"
                type="number"
                required
                v-model.number="data.resource.cpuCores"
                min="0.25"
                max="32"
                step="0.25"
              /><span class="muted font-normal">{{
                tr("cpuHint")
              }}</span></label
            >
            <label class="label gap-3 text-sm"
              >{{ tr("memory")
              }}<input
                class="field rounded-md! py-[7px]"
                :disabled="busy"
                type="number"
                required
                v-model.number="data.resource.memoryMB"
                min="512"
                max="32768"
                step="128"
              /><span class="muted font-normal">{{
                tr("memoryHint")
              }}</span></label
            >
          </div>
          <p class="muted">{{ tr("safetyNote") }}</p>
          <div class="toolbar gap-3">
            <button class="btn solid rounded-md!" :disabled="busy || unchanged">
              {{ tr("save") }}
            </button>
            <button
              type="button"
              class="btn rounded-md!"
              :disabled="busy"
              @click="data.resource = { cpuCores: 1, memoryMB: 768 }"
            >
              {{ tr("lightPreset") }}
            </button>
            <button
              type="button"
              class="btn rounded-md!"
              :disabled="busy"
              @click="data.resource = { cpuCores: 2, memoryMB: 2048 }"
            >
              {{ tr("defaultPreset") }}
            </button>
          </div>
        </form>
      </section>
    </State>
  </section>
</template>
