<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useSessionStore } from "../stores/session";

const email = ref("");
const password = ref("");
const error = ref("");
const submitting = ref(false);
const router = useRouter();
const session = useSessionStore();

async function submit() {
  if (submitting.value) return;
  submitting.value = true;
  error.value = "";
  try {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.value.trim(), password: password.value }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const messages: Record<string, string> = {
        user_exists: "该邮箱已经注册",
        invalid_data: "请检查邮箱格式和密码长度（至少 6 位）",
      };
      throw new Error(messages[result.error] || "注册失败，请稍后重试");
    }
    await session.load(true);
    await router.replace("/");
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "注册失败";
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
      <h1>创建账户</h1>
      <p class="muted">注册后即可进入 PiWork 工作区。</p>
      <label>邮箱<input v-model.trim="email" autocomplete="email" type="email" required /></label>
      <label>密码<input v-model="password" autocomplete="new-password" type="password" minlength="6" required /></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="primary-button" :disabled="submitting">{{ submitting ? "注册中…" : "注册" }}</button>
      <p class="muted">已有账户？ <RouterLink to="/login">登录</RouterLink></p>
    </form>
  </main>
</template>
