<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();
const error = ref("");
const joining = ref(true);

onMounted(async () => {
  const chatId = typeof route.params.id === "string" ? route.params.id : "";
  const token = typeof route.query.t === "string" ? route.query.t : "";
  if (!chatId || !token) {
    error.value = "分享链接无效或缺少必要参数";
    joining.value = false;
    return;
  }
  try {
    const response = await fetch("/api/chat/share/join", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId, token }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "加入协作失败");
    await router.replace({ name: "chat", params: { id: chatId } });
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "加入协作失败";
  } finally {
    joining.value = false;
  }
});
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <div class="brand-mark">π</div>
      <h1>{{ joining ? "正在加入对话…" : "无法加入对话" }}</h1>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-else class="muted">正在验证分享链接和账户权限。</p>
      <RouterLink v-if="error" class="primary-button" to="/">返回工作区</RouterLink>
    </section>
  </main>
</template>
