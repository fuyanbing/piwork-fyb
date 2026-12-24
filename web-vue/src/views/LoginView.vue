<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "../stores/session";

const email = ref("");
const password = ref("");
const error = ref("");
const submitting = ref(false);
const route = useRoute();
const router = useRouter();
const session = useSessionStore();

async function submit() {
  if (submitting.value) return;
  submitting.value = true;
  error.value = "";
  try {
    await session.signIn(email.value, password.value);
    const requested = typeof route.query.callbackUrl === "string" ? route.query.callbackUrl : "/";
    const callbackUrl = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/";
    await router.replace(callbackUrl);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "Unable to sign in";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <form class="login-card" @submit.prevent="submit">
      <div class="brand-mark">π</div>
      <p class="eyebrow">PIWORK WORKSPACE</p>
      <h1>Welcome back</h1>
      <p class="muted">Sign in to continue to your workspace.</p>
      <label>
        Email
        <input v-model.trim="email" autocomplete="username" type="email" required />
      </label>
      <label>
        Password
        <input v-model="password" autocomplete="current-password" type="password" required />
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="primary-button" :disabled="submitting">
        {{ submitting ? "Signing in…" : "Sign in" }}
      </button>
      <p class="muted">还没有账户？ <RouterLink to="/register">注册</RouterLink></p>
    </form>
  </main>
</template>
