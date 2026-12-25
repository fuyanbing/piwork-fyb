<script setup lang="ts">
import { ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { request, useResource } from "../../composables/actions";
import { t } from "../../i18n";
import Preferences from "../../components/Preferences.vue";
import State from "../../components/State.vue";
const path = "/api/admin/upload-settings";
const { data, error, loading, load } = useResource(() => path, {
  maxFileSizeMB: 100,
});
const busy = ref(false),
  savedLimit = ref<number>();
watch(data, (d) => (savedLimit.value = d.maxFileSizeMB));
async function save() {
  busy.value = true;
  try {
    await request(path, "PATCH", { maxFileSizeMB: data.value.maxFileSizeMB });
    ElMessage.success(t("settings.uploads.saved"));
    await load();
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="mx-auto max-w-[840px]">
    <h1 class="heading">{{ t("settings.generalSettings") }}</h1>
    <p class="muted mt-2">
      {{ t("settings.configureThePlatformSCoreExperience") }}
    </p>
    <Preferences />
    <section class="panel mt-6">
      <h2 class="panel-title">{{ t("settings.uploads.title") }}</h2>
      <State :loading="loading" :error="error" @retry="load">
        <form class="row py-5!" @submit.prevent="save">
          <label class="flex-1" for="limit"
            >{{ t("settings.uploads.label")
            }}<span class="muted mt-1 block">{{
              t("settings.uploads.range")
            }}</span></label
          ><input
            id="limit"
            class="field w-24!"
            v-model.number="data.maxFileSizeMB"
            min="1"
            max="100"
            type="number"
            required
          />
          MB<button
            class="btn solid"
            :disabled="busy || savedLimit === data.maxFileSizeMB"
          >
            {{ t("settings.uploads.save") }}
          </button>
        </form>
      </State>
    </section>
  </section>
</template>
