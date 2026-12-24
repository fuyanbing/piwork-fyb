<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();
const error = ref("");
const joining = ref(true);

onMounted(async () => {
  const projectId = typeof route.params.projectId === "string" ? route.params.projectId : "";
  const token = typeof route.query.t === "string" ? route.query.t : "";
  if (!projectId || !token) {
    error.value = "项目分享链接无效或缺少必要参数";
    joining.value = false;
    return;
  }
  try {
    const response = await fetch("/api/projects/share/join", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, token }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "加入项目失败");
    await router.replace({ name: "project", params: { projectId } });
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "加入项目失败";
  } finally {
    joining.value = false;
  }
});
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <div class="brand-mark">π</div><h1>{{ joining ? "正在加入项目…" : "无法加入项目" }}</h1>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-else class="muted">正在验证项目分享链接和账户权限。</p>
      <RouterLink v-if="error" class="primary-button" to="/projects">返回项目列表</RouterLink>
    </section>
  </main>
</template>
