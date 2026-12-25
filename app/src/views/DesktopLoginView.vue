<script setup lang="ts">
import { t } from "../i18n";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { useSessionStore } from "../stores/session";

const route = useRoute();
const session = useSessionStore();
const busy = ref(false);
const callback = ref("");
const error = ref("");
const state = computed(() =>
  typeof route.query.state === "string" ? route.query.state : "",
);
const challenge = computed(() =>
  typeof route.query.challenge === "string" ? route.query.challenge : "",
);
const valid = computed(
  () =>
    /^[A-Za-z0-9_-]{43}$/.test(state.value) &&
    /^[A-Za-z0-9_-]{43}$/.test(challenge.value),
);
const identity = computed(
  () => session.user?.email || session.user?.name || "",
);

async function connect() {
  if (!valid.value || busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    const response = await fetch("/api/auth/desktop/authorize", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challenge: challenge.value, state: state.value }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Authorization failed");
    const url = new URL(data.callback);
    if (
      url.protocol !== "piwork:" ||
      url.host !== "auth" ||
      url.pathname !== "/callback"
    ) {
      throw new Error("Invalid callback");
    }
    callback.value = url.href;
    window.location.assign(url.href);
  } catch (cause) {
    error.value = t("desktopLogin.error");
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <img alt="PiWork" src="/piwork-logo.svg" class="size-12" />
      <h1>
        {{ t(callback ? "desktopLogin.readyTitle" : "desktopLogin.title") }}
      </h1>
      <p class="muted">
        {{
          t(
            !valid
              ? "desktopLogin.invalid"
              : callback
                ? "desktopLogin.readyDescription"
                : "desktopLogin.description",
          )
        }}
      </p>
      <p v-if="valid">{{ identity }}</p>
      <p class="error" v-if="error">{{ error }}</p>
      <a class="btn" v-if="callback" :href="callback">{{
        t("desktopLogin.openClient")
      }}</a
      ><button v-if="valid" class="btn solid" :disabled="busy" @click="connect">
        {{
          t(
            busy
              ? "desktopLogin.connecting"
              : callback
                ? "desktopLogin.retry"
                : "desktopLogin.authorize",
          )
        }}
      </button>
    </section>
  </main>
</template>
