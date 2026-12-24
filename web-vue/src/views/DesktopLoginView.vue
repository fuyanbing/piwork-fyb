<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { useSessionStore } from "../stores/session";

const route = useRoute();
const session = useSessionStore();
const busy = ref(false);
const callback = ref("");
const error = ref("");
const state = computed(() => typeof route.query.state === "string" ? route.query.state : "");
const challenge = computed(() => typeof route.query.challenge === "string" ? route.query.challenge : "");
const valid = computed(() => /^[A-Za-z0-9_-]{43}$/.test(state.value) && /^[A-Za-z0-9_-]{43}$/.test(challenge.value));
const identity = computed(() => session.user?.email || session.user?.name || "");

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
    if (url.protocol !== "piwork:" || url.host !== "auth" || url.pathname !== "/callback") {
      throw new Error("Invalid callback");
    }
    callback.value = url.href;
    window.location.assign(url.href);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "授权失败";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <div class="brand-mark">π</div>
      <p class="eyebrow">PIWORK DESKTOP</p>
      <h1>{{ callback ? "桌面端已授权" : "连接 PiWork 桌面端" }}</h1>
      <p class="muted">{{ valid ? "允许桌面客户端使用当前登录账户完成安全连接。" : "授权请求无效，请返回桌面端重新发起连接。" }}</p>
      <p v-if="valid" class="desktop-identity">{{ identity }}</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <a v-if="callback" class="primary-button" :href="callback">打开桌面客户端</a>
      <button v-if="valid" class="primary-button" :disabled="busy" @click="connect">{{ busy ? "正在授权…" : callback ? "重新授权" : "授权并连接" }}</button>
    </section>
  </main>
</template>
