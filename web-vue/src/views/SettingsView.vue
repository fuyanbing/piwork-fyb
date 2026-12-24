<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { apiFetch } from "../api/client";
import { useSessionStore } from "../stores/session";

type ProfileData = {
  account: { name: string | null; email: string; image: string | null; role?: string | null; roles?: string[] };
  stats: { totalTokens: number; longestSeconds: number };
  activity: Array<{ date: string; count: number; tokens: number | null }>;
};
const route = useRoute();
const session = useSessionStore();
const profile = ref<ProfileData | null>(null);
const loading = ref(false);
const saving = ref(false);
const notice = ref("");
const name = ref("");
const currentPassword = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const section = computed(() => {
  const value = typeof route.params.section === "string" ? route.params.section : "profile";
  return ["profile", "security", "usage"].includes(value) ? value : "profile";
});
const title = computed(() => ({ profile: "个人资料", security: "安全设置", usage: "使用统计" })[section.value]);
const displayName = computed(() => profile.value?.account.name || profile.value?.account.email.split("@")[0] || "User");

async function load() {
  loading.value = true;
  notice.value = "";
  try {
    const result = await apiFetch<{ profile: ProfileData }>("/api/profile");
    profile.value = result.profile;
    name.value = result.profile.account.name || result.profile.account.email.split("@")[0];
  } catch (cause) {
    notice.value = cause instanceof Error ? cause.message : "资料加载失败";
  } finally {
    loading.value = false;
  }
}
async function saveName() {
  if (!name.value.trim() || saving.value) return;
  saving.value = true;
  notice.value = "";
  try {
    await apiFetch("/api/profile", { method: "PATCH", body: JSON.stringify({ name: name.value.trim() }) });
    await load();
    notice.value = "个人资料已保存";
  } catch (cause) {
    notice.value = cause instanceof Error ? cause.message : "保存失败";
  } finally {
    saving.value = false;
  }
}
async function savePassword() {
  if (saving.value) return;
  if (newPassword.value !== confirmPassword.value) {
    notice.value = "两次输入的新密码不一致";
    return;
  }
  saving.value = true;
  notice.value = "";
  try {
    await apiFetch("/api/profile", { method: "PATCH", body: JSON.stringify({ currentPassword: currentPassword.value, newPassword: newPassword.value }) });
    currentPassword.value = "";
    newPassword.value = "";
    confirmPassword.value = "";
    notice.value = "密码已更新";
  } catch (cause) {
    notice.value = cause instanceof Error ? cause.message : "密码更新失败";
  } finally {
    saving.value = false;
  }
}
async function updateAvatar(file?: File) {
  const form = new FormData();
  if (file) form.append("file", file);
  else form.append("remove", "true");
  saving.value = true;
  notice.value = "";
  try {
    const response = await fetch("/api/profile/avatar", { method: "POST", credentials: "include", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "头像更新失败");
    await load();
    notice.value = "头像已更新";
  } catch (cause) {
    notice.value = cause instanceof Error ? cause.message : "头像更新失败";
  } finally {
    saving.value = false;
  }
}
function onAvatarChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  if (file.size > 2 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    notice.value = "头像仅支持 2MB 以内的 PNG、JPEG 或 WebP 图片";
    return;
  }
  void updateAvatar(file);
}
function formatNumber(value: number) {
  return new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 1 }).format(value || 0);
}
onMounted(load);
watch(section, load);
</script>

<template>
  <div class="resource-shell">
    <aside class="sidebar">
      <RouterLink class="brand" to="/"><span class="brand-mark small">π</span> PiWork</RouterLink>
      <nav class="nav-list">
        <RouterLink class="nav-item" to="/">聊天</RouterLink>
        <RouterLink class="nav-item" to="/projects">项目</RouterLink>
        <RouterLink class="nav-item" to="/documents">文档库</RouterLink>
        <RouterLink class="nav-item" to="/skills">Skills</RouterLink>
        <RouterLink class="nav-item" to="/scheduled-tasks">定时任务</RouterLink>
        <RouterLink class="nav-item" to="/settings/profile">个人设置</RouterLink>
        <RouterLink class="nav-item" to="/admin">管理后台</RouterLink>
      </nav>
      <div class="sidebar-footer"><span class="avatar">{{ (session.user?.name || session.user?.email || "U").slice(0,1).toUpperCase() }}</span><span class="user-label">{{ session.user?.name || session.user?.email }}</span></div>
    </aside>
    <main class="resource-main">
      <header class="topbar"><span>{{ title }}</span><nav class="settings-tabs"><RouterLink to="/settings/profile">资料</RouterLink><RouterLink to="/settings/security">安全</RouterLink><RouterLink to="/settings/usage">用量</RouterLink></nav></header>
      <section class="resource-content">
        <p class="eyebrow">ACCOUNT</p><h1>{{ title }}</h1>
        <p v-if="notice" class="notice-text" role="status">{{ notice }}</p>
        <p v-if="loading" class="muted">正在加载…</p>
        <template v-else-if="profile && section === 'profile'">
          <section class="settings-card profile-summary">
            <img v-if="profile.account.image" :src="profile.account.image" alt="Avatar" />
            <span v-else class="avatar large">{{ displayName.slice(0,1).toUpperCase() }}</span>
            <div><strong>{{ displayName }}</strong><p class="muted">{{ profile.account.email }}</p></div>
            <label class="send-button upload-avatar">更换头像<input type="file" accept="image/png,image/jpeg,image/webp" @change="onAvatarChange" /></label>
            <button v-if="profile.account.image" class="icon-button" :disabled="saving" @click="updateAvatar()">移除头像</button>
          </section>
          <form class="settings-card settings-form" @submit.prevent="saveName">
            <h2>账户信息</h2>
            <label>姓名<input v-model="name" maxlength="64" required /></label>
            <label>邮箱<input :value="profile.account.email" disabled /></label>
            <label>角色<input :value="(profile.account.roles || []).join('、') || profile.account.role || '未分配'" disabled /></label>
            <button class="send-button" :disabled="saving || !name.trim()">{{ saving ? "保存中…" : "保存资料" }}</button>
          </form>
        </template>
        <form v-else-if="profile && section === 'security'" class="settings-card settings-form" @submit.prevent="savePassword">
          <h2>修改密码</h2>
          <p class="muted">新密码至少 8 个字符。</p>
          <label>当前密码<input v-model="currentPassword" type="password" autocomplete="current-password" required /></label>
          <label>新密码<input v-model="newPassword" type="password" autocomplete="new-password" minlength="8" required /></label>
          <label>确认新密码<input v-model="confirmPassword" type="password" autocomplete="new-password" minlength="8" required /></label>
          <button class="send-button" :disabled="saving || !currentPassword || newPassword.length < 8">{{ saving ? "更新中…" : "更新密码" }}</button>
        </form>
        <section v-else-if="profile && section === 'usage'" class="settings-card">
          <h2>累计使用情况</h2>
          <div class="usage-metrics">
            <div><strong>{{ formatNumber(profile.stats.totalTokens) }}</strong><span>累计 Token</span></div>
            <div><strong>{{ Math.floor(profile.stats.longestSeconds / 60) }} 分钟</strong><span>最长会话</span></div>
            <div><strong>{{ profile.activity.filter((day) => day.count > 0).length }}</strong><span>活跃天数</span></div>
          </div>
          <h2 class="activity-title">最近活动</h2>
          <div class="activity-list">
            <div v-for="day in profile.activity.slice(-90).reverse()" :key="day.date" class="activity-row">
              <span>{{ day.date }}</span><span>{{ day.count }} 次对话</span><span>{{ day.tokens === null ? "未记录" : formatNumber(day.tokens) + " tokens" }}</span>
            </div>
          </div>
        </section>
      </section>
    </main>
  </div>
</template>
