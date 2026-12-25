<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { request } from "../composables/actions";
import { t } from "../i18n";
const route = useRoute(),
  router = useRouter();
const project = Boolean(route.params.projectId);
const id = String(route.params.projectId || route.params.id),
  token = route.query.t;
const busy = ref(false),
  error = ref("");
async function join(fork = false) {
  busy.value = true;
  try {
    const response = await request<{ chatId?: string }>(
      fork
        ? "/api/chat/fork"
        : project
          ? "/api/projects/share/join"
          : "/api/chat/share/join",
      "POST",
      { [project ? "projectId" : "chatId"]: id, token },
    );
    await router.replace(
      project ? "/projects/" + id : "/chat/" + (response.chatId || id),
    );
  } catch (e) {
    error.value = e instanceof Error ? e.message : t("chat.join.actionFailed");
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <main class="login-page">
    <section class="login-card">
      <img src="/piwork-logo.svg" class="size-11" alt="PiWork" />
      <h1>
        {{
          t(
            !token
              ? "chat.join.linkInvalidTitle"
              : project
                ? "chat.shareDialog.projectTitle"
                : "chat.join.eyebrow",
          )
        }}
      </h1>
      <p class="muted">
        {{
          t(
            !token
              ? "chat.join.linkInvalidDescription"
              : project
                ? "chat.shareDialog.projectDescription"
                : "chat.join.chooseHint",
          )
        }}
      </p>
      <p class="error" v-if="error">{{ error }}</p>
      <div class="toolbar" v-if="token">
        <button class="btn solid" :disabled="busy" @click="join()">
          {{ t("chat.join.join") }}</button
        ><button
          v-if="!project"
          class="btn"
          :disabled="busy"
          @click="join(true)"
        >
          {{ t("chat.join.fork") }}
        </button>
      </div>
      <RouterLink to="/">{{ t("common.backToApp") }}</RouterLink>
    </section>
  </main>
</template>
