<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { apiFetch, createId } from "../api/client";
import { useSessionStore } from "../stores/session";

type ResourceRecord = Record<string, unknown>;
type PageKey = "projects" | "project" | "documents" | "skills" | "tasks" | "admin" | "unknown";
const route = useRoute();
const router = useRouter();
const session = useSessionStore();
const loading = ref(false);
const error = ref("");
const data = ref<unknown>(null);
const name = ref("");
const taskPrompt = ref("");
const taskCron = ref("0 9 * * *");
const taskTimezone = ref("Asia/Shanghai");
const uploadFile = ref<File | null>(null);
const projectSourceFile = ref<File | null>(null);
const projectName = ref("");
const memberName = ref("");
const memberEmail = ref("");
const memberPassword = ref("");
const memberRole = ref("member");
const departmentName = ref("");
const roleName = ref("");
const roleDescription = ref("");
const mcpName = ref("");
const mcpTransport = ref("http");
const mcpUrl = ref("");
const mcpCommand = ref("");
const mcpDescription = ref("");
const sandboxCpu = ref(2);
const sandboxMemory = ref(2048);
const uploadMaxSize = ref(100);
const actionNotice = ref("");
const uploading = ref(false);
const creating = ref(false);
const projectId = computed(() => typeof route.params.projectId === "string" ? route.params.projectId : "");
const folderId = computed(() => typeof route.query.folder === "string" ? route.query.folder : null);
const page = computed<PageKey>(() => {
  if (route.path === "/projects") return "projects";
  if (route.path.startsWith("/projects/")) return "project";
  if (route.path.startsWith("/documents")) return "documents";
  if (route.path.startsWith("/skills")) return "skills";
  if (route.path.startsWith("/scheduled-tasks")) return "tasks";
  if (route.path.startsWith("/admin")) return "admin";
  return "unknown";
});
const title = computed(() => {
  if (page.value === "admin") {
    const labels: Record<string, string> = {
      "/admin": "管理控制台",
      "/admin/data": "数据管理",
      "/admin/models": "模型与供应商",
      "/admin/organization": "组织架构",
      "/admin/roles": "角色权限",
      "/admin/members": "成员管理",
      "/admin/conversations": "对话记录",
      "/admin/sandboxes": "沙箱管理",
      "/admin/sandbox-settings": "沙箱设置",
      "/admin/skills": "Skills 管理",
      "/admin/token-statistics": "Token 统计",
      "/admin/tools": "MCP 与工具",
      "/admin/settings": "搜索设置",
      "/admin/upload-settings": "上传设置",
      "/admin/pi-packages": "Pi Packages",
    };
    return labels[route.path.replace(/\/$/, "")] || "管理控制台";
  }
  return ({
    projects: "项目空间",
    project: "项目详情",
    documents: "文档库",
    skills: "Skills",
    tasks: "定时任务",
    admin: "管理控制台",
    unknown: "工作区",
  } as Record<PageKey, string>)[page.value];
});
const adminEndpoint = computed(() => {
  const path = route.path.replace(/\/$/, "");
  const endpoints: Record<string, string> = {
    "/admin": "/api/admin/overview",
    "/admin/models": "/api/admin/model-plugins",
    "/admin/organization": "/api/admin/organization",
    "/admin/roles": "/api/admin/roles",
    "/admin/members": "/api/admin/members",
    "/admin/conversations": "/api/admin/conversations?days=7&model=all&page=1&pageSize=10&project=all&sort=desc&status=all",
    "/admin/sandboxes": "/api/admin/sandboxes",
    "/admin/sandbox-settings": "/api/admin/sandbox-settings",
    "/admin/skills": "/api/admin/skills",
    "/admin/token-statistics": "/api/admin/token-statistics?start=" + new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10) + "&end=" + new Date().toISOString().slice(0, 10) + "&department=all",
    "/admin/tools": "/api/admin/mcp-servers",
    "/admin/settings": "/api/admin/search-settings",
    "/admin/upload-settings": "/api/admin/upload-settings",
    "/admin/pi-packages": "/api/admin/pi-packages/catalog",
  };
  return endpoints[path] || "/api/admin/overview";
});
const endpoint = computed(() => ({
  projects: "/api/projects",
  project: `/api/projects/${encodeURIComponent(projectId.value)}`,
  documents: "/api/library",
  skills: "/api/skills",
  tasks: "/api/scheduled-tasks",
  admin: adminEndpoint.value,
  unknown: "",
}[page.value]));

async function load() {
  if (!endpoint.value) return;
  loading.value = true;
  error.value = "";
  try {
    if (page.value === "project") {
      const [project, chats, sources] = await Promise.all([
        apiFetch<{ project: ResourceRecord }>(endpoint.value),
        apiFetch<{ chats: ResourceRecord[] }>(endpoint.value + "/chats"),
        apiFetch<{ sources: ResourceRecord[] }>(endpoint.value + "/sources"),
      ]);
      projectName.value = String(project.project.name || "");
      data.value = { project: project.project, chats: chats.chats, sources: sources.sources };
    } else if (page.value === "skills") {
      const [active, catalog] = await Promise.all([
        apiFetch("/api/skills"),
        apiFetch("/api/skills/catalog"),
      ]);
      data.value = { active, catalog };
    } else {
      data.value = await apiFetch(endpoint.value);
      if (route.path === "/admin/sandbox-settings") {
        const resource = (data.value as ResourceRecord).resource as ResourceRecord;
        sandboxCpu.value = Number(resource?.cpuCores || 2);
        sandboxMemory.value = Number(resource?.memoryMB || 2048);
      }
      if (route.path === "/admin/upload-settings") {
        uploadMaxSize.value = Number((data.value as ResourceRecord).maxFileSizeMB || 100);
      }
    }
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "加载失败";
  } finally {
    loading.value = false;
  }
}
async function createItem() {
  if (!name.value.trim() || creating.value) return;
  creating.value = true;
  error.value = "";
  try {
    if (page.value === "projects") {
      await apiFetch("/api/projects", { method: "POST", body: JSON.stringify({ name: name.value.trim() }) });
    } else if (page.value === "documents") {
      await apiFetch("/api/library", { method: "POST", body: JSON.stringify({ name: name.value.trim(), parentId: folderId.value }) });
    }
    name.value = "";
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "创建失败";
  } finally {
    creating.value = false;
  }
}
async function uploadLibraryFile() {
  if (!uploadFile.value || uploading.value) return;
  uploading.value = true;
  error.value = "";
  try {
    const form = new FormData();
    form.append("file", uploadFile.value);
    form.append("library", "true");
    if (folderId.value) form.append("parentId", folderId.value);
    const response = await fetch("/api/files/upload", { method: "POST", credentials: "include", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "文件上传失败");
    uploadFile.value = null;
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "文件上传失败";
  } finally {
    uploading.value = false;
  }
}
async function saveSandboxSettings() {
  try {
    await apiFetch("/api/admin/sandbox-settings", { method: "PATCH", body: JSON.stringify({ cpuCores: Number(sandboxCpu.value), memoryMB: Number(sandboxMemory.value) }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "沙箱设置保存失败";
  }
}
async function saveUploadSettings() {
  try {
    await apiFetch("/api/admin/upload-settings", { method: "PATCH", body: JSON.stringify({ maxFileSizeMB: Number(uploadMaxSize.value) }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "上传设置保存失败";
  }
}
async function sandboxAction(item: ResourceRecord, action: "destroy" | "renew") {
  try {
    await apiFetch("/api/admin/sandboxes", { method: "POST", body: JSON.stringify({ provider: item.provider, externalId: item.externalId, action }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "沙箱操作失败";
  }
}
async function memberAction(item: ResourceRecord, action: "toggle" | "delete") {
  const id = String(item.id || "");
  if (!id) return;
  if (action === "delete" && !window.confirm("确定删除成员账户吗？此操作不可撤销。")) return;
  try {
    if (action === "delete") {
      await apiFetch("/api/admin/members", { method: "DELETE", body: JSON.stringify({ id }) });
    } else {
      await apiFetch("/api/admin/members", {
        method: "PATCH",
        body: JSON.stringify({
          id,
          name: item.name,
          role: item.role,
          status: item.status === "enabled" ? "disabled" : "enabled",
          title: item.title,
          departmentId: item.departmentId,
        }),
      });
    }
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "成员操作失败";
  }
}
async function departmentAction(item: ResourceRecord, action: "rename" | "delete") {
  const id = String(item.id || "");
  if (!id) return;
  if (action === "delete" && !window.confirm("确定删除这个部门吗？")) return;
  const name = action === "rename" ? window.prompt("输入部门名称", String(item.name || "")) : null;
  if (action === "rename" && !name?.trim()) return;
  try {
    if (action === "delete") await apiFetch("/api/admin/organization", { method: "DELETE", body: JSON.stringify({ id }) });
    else await apiFetch("/api/admin/organization", { method: "PATCH", body: JSON.stringify({ id, name: name?.trim(), parentId: item.parentId ?? null, leaderId: item.leaderId ?? null }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "部门操作失败";
  }
}
async function roleAction(item: ResourceRecord, action: "rename" | "delete") {
  const id = String(item.id || "");
  if (!id) return;
  if (action === "delete" && !window.confirm("确定删除这个角色吗？")) return;
  const name = action === "rename" ? window.prompt("输入角色名称", String(item.name || "")) : null;
  if (action === "rename" && !name?.trim()) return;
  try {
    if (action === "delete") await apiFetch("/api/admin/roles", { method: "DELETE", body: JSON.stringify({ id }) });
    else await apiFetch("/api/admin/roles", { method: "PATCH", body: JSON.stringify({ id, name: name?.trim(), description: item.description ?? "" }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "角色操作失败";
  }
}
async function mcpAction(item: ResourceRecord, action: "toggle" | "delete") {
  const id = String(item.id || "");
  if (!id) return;
  if (action === "delete" && !window.confirm("确定删除这个 MCP 服务吗？")) return;
  try {
    const url = "/api/admin/mcp-servers/" + encodeURIComponent(id);
    if (action === "delete") await apiFetch(url, { method: "DELETE" });
    else await apiFetch(url, { method: "PATCH", body: JSON.stringify({ enabled: !item.enabled }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "MCP 服务操作失败";
  }
}
async function createAdminResource() {
  if (creating.value) return;
  creating.value = true;
  error.value = "";
  try {
    if (route.path === "/admin/members") {
      await apiFetch("/api/admin/members", { method: "POST", body: JSON.stringify({ name: memberName.value.trim(), email: memberEmail.value.trim(), password: memberPassword.value, role: memberRole.value }) });
      memberName.value = ""; memberEmail.value = ""; memberPassword.value = "";
    } else if (route.path === "/admin/organization") {
      await apiFetch("/api/admin/organization", { method: "POST", body: JSON.stringify({ name: departmentName.value.trim(), parentId: null, leaderId: null }) });
      departmentName.value = "";
    } else if (route.path === "/admin/roles") {
      await apiFetch("/api/admin/roles", { method: "POST", body: JSON.stringify({ name: roleName.value.trim(), description: roleDescription.value.trim() }) });
      roleName.value = ""; roleDescription.value = "";
    } else if (route.path === "/admin/tools") {
      const body = mcpTransport.value === "http"
        ? { name: mcpName.value.trim(), transport: "http", url: mcpUrl.value.trim(), description: mcpDescription.value.trim(), enabled: true, args: [], env: {}, headers: {} }
        : { name: mcpName.value.trim(), transport: "stdio", command: mcpCommand.value.trim(), description: mcpDescription.value.trim(), enabled: true, args: [], env: {}, headers: {} };
      await apiFetch("/api/admin/mcp-servers", { method: "POST", body: JSON.stringify(body) });
      mcpName.value = ""; mcpUrl.value = ""; mcpCommand.value = ""; mcpDescription.value = "";
    }
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "创建失败";
  } finally {
    creating.value = false;
  }
}
async function createTask() {
  if (!taskPrompt.value.trim() || creating.value) return;
  creating.value = true;
  error.value = "";
  try {
    await apiFetch("/api/scheduled-tasks", { method: "POST", body: JSON.stringify({ prompt: taskPrompt.value.trim(), schedule: { cron: taskCron.value.trim(), timezone: taskTimezone.value.trim() }, taskType: "agent" }) });
    taskPrompt.value = "";
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "创建任务失败";
  } finally {
    creating.value = false;
  }
}
async function taskAction(item: ResourceRecord, action: "pause" | "resume" | "run" | "delete") {
  const id = String(item.id || "");
  if (!id) return;
  if (action === "delete" && !window.confirm("确定删除这个定时任务吗？")) return;
  try {
    const url = "/api/scheduled-tasks/" + encodeURIComponent(id);
    if (action === "delete") await apiFetch(url, { method: "DELETE" });
    else await apiFetch(url, { method: "POST", body: JSON.stringify({ action }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "任务操作失败";
  }
}
async function saveProjectName() {
  if (!projectName.value.trim()) return;
  try {
    await apiFetch(endpoint.value, { method: "PATCH", body: JSON.stringify({ name: projectName.value.trim() }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "项目名称保存失败";
  }
}
async function deleteProject() {
  if (!window.confirm("确定删除此项目及其项目资料吗？")) return;
  try {
    await apiFetch(endpoint.value, { method: "DELETE" });
    await router.replace({ name: "projects" });
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "项目删除失败";
  }
}
async function uploadProjectSource() {
  if (!projectSourceFile.value) return;
  const form = new FormData();
  form.append("file", projectSourceFile.value);
  try {
    const response = await fetch(endpoint.value + "/sources", { method: "POST", credentials: "include", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "项目资料上传失败");
    projectSourceFile.value = null;
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "项目资料上传失败";
  }
}
async function deleteProjectSource(sourceId: string) {
  if (!window.confirm("确定移除此项目资料吗？")) return;
  try {
    await apiFetch(endpoint.value + "/sources/" + encodeURIComponent(sourceId), { method: "DELETE" });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "资料删除失败";
  }
}
async function shareProject() {
  try {
    const projectShareUrl = "/api/projects/share?projectId=" + encodeURIComponent(projectId.value);
    const info = await apiFetch<{ isOwner: boolean; invite: unknown | null }>(projectShareUrl);
    if (!info.isOwner) throw new Error("只有项目所有者可以分享项目");
    const created = await apiFetch<{ token: string | null }>("/api/projects/share", {
      method: "POST",
      body: JSON.stringify({ projectId: projectId.value, ...(info.invite ? { regenerate: true } : {}) }),
    });
    if (!created.token) throw new Error("项目分享链接未能生成");
    const url = window.location.origin + "/projects/" + encodeURIComponent(projectId.value) + "/join?t=" + encodeURIComponent(created.token);
    await navigator.clipboard.writeText(url);
    actionNotice.value = "项目分享链接已复制；重新生成会使旧链接失效。";
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "项目分享失败";
  }
}
async function createProjectChat() {
  const result = await apiFetch<{ chat: { id: string } }>(`/api/projects/${encodeURIComponent(projectId.value)}/chats`, {
    method: "POST",
    body: JSON.stringify({ id: createId(), title: "New chat" }),
  });
  await router.push({ name: "project-chat", params: { projectId: projectId.value, id: result.chat.id } });
}
const libraryItems = computed(() => rows(data.value));
const visibleLibraryItems = computed(() => libraryItems.value.filter((item) => (item.parentId ?? null) === folderId.value));
const folderBreadcrumbs = computed(() => {
  const byId = new Map(libraryItems.value.map((item) => [String(item.id), item]));
  const trail: ResourceRecord[] = [];
  let current = folderId.value ? byId.get(folderId.value) : undefined;
  while (current) {
    trail.unshift(current);
    current = current.parentId ? byId.get(String(current.parentId)) : undefined;
  }
  return trail;
});
function openFolder(id: string | null) {
  void router.push({ path: "/documents", query: id ? { folder: id } : {} });
}
async function renameLibraryItem(item: ResourceRecord) {
  const nextName = window.prompt("输入新的名称", String(item.name || ""));
  if (!nextName?.trim() || nextName.trim() === item.name) return;
  try {
    await apiFetch("/api/library/" + encodeURIComponent(String(item.id)), { method: "PATCH", body: JSON.stringify({ name: nextName.trim() }) });
    await load();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "重命名失败";
  }
}
function rows(value: unknown): ResourceRecord[] {
  if (Array.isArray(value)) return value.filter((item): item is ResourceRecord => Boolean(item) && typeof item === "object");
  if (!value || typeof value !== "object") return [];
  const obj = value as Record<string, unknown>;
  for (const candidate of Object.values(obj)) {
    if (Array.isArray(candidate)) return candidate.filter((item): item is ResourceRecord => Boolean(item) && typeof item === "object");
  }
  return [];
}
function display(value: unknown) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function recordTitle(item: ResourceRecord) {
  return String(item.name || item.title || item.displayName || item.id || "项目");
}
onMounted(load);
watch(() => route.fullPath, load);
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
      <header class="topbar"><span>{{ title }}</span><button class="icon-button" @click="router.push('/')">返回聊天</button></header>
      <section class="resource-content">
        <div class="resource-heading"><div><p class="eyebrow">PIWORK WORKSPACE</p><h1>{{ title }}</h1></div>
          <div v-if="page === 'project'" class="topbar-actions"><button class="attach-button" @click="shareProject">分享项目</button><button class="send-button" @click="createProjectChat">在项目中发起对话</button></div>
        </div>
        <form v-if="page === 'projects' || page === 'documents'" class="resource-create" @submit.prevent="createItem">
          <input v-model="name" :placeholder="page === 'projects' ? '输入项目名称' : '输入文件夹名称'" maxlength="128" />
          <button class="send-button" :disabled="!name.trim() || creating">{{ creating ? "创建中…" : "创建" }}</button>
        </form>
        <form v-if="page === 'documents'" class="resource-create upload-form" @submit.prevent="uploadLibraryFile">
          <input type="file" @change="uploadFile = ($event.target as HTMLInputElement).files?.[0] || null" />
          <button class="send-button" :disabled="!uploadFile || uploading">{{ uploading ? "上传中…" : "上传文件" }}</button>
        </form>
        <form v-if="page === 'tasks'" class="task-create" @submit.prevent="createTask">
          <label>任务指令<textarea v-model="taskPrompt" rows="3" maxlength="10000" placeholder="例如：每天检查项目进度并生成摘要" required /></label>
          <div class="task-schedule"><label>Cron 表达式<input v-model="taskCron" placeholder="0 9 * * *" required /></label><label>时区<input v-model="taskTimezone" placeholder="Asia/Shanghai" required /></label></div>
          <button class="send-button" :disabled="!taskPrompt.trim() || creating">{{ creating ? "创建中…" : "创建定时任务" }}</button>
        </form>
        <p v-if="actionNotice" class="notice-text" role="status">{{ actionNotice }}</p>
        <p v-if="loading" class="muted">正在加载…</p>
        <p v-else-if="error" class="error" role="alert">{{ error }}</p>
        <div v-else-if="page === 'project' && data" class="resource-list">
          <form class="resource-create" @submit.prevent="saveProjectName"><input v-model="projectName" maxlength="128" aria-label="项目名称" /><button class="send-button">保存名称</button><button type="button" class="icon-button danger" @click="deleteProject">删除项目</button></form>
          <h2>项目资料</h2>
          <form class="resource-create upload-form" @submit.prevent="uploadProjectSource"><input type="file" @change="projectSourceFile = ($event.target as HTMLInputElement).files?.[0] || null" /><button class="send-button" :disabled="!projectSourceFile">上传资料</button></form>
          <article v-for="source in rows((data as ResourceRecord).sources)" :key="String(source.id)" class="resource-row"><strong>{{ recordTitle(source) }}</strong><span>{{ display(source.type || source.size) }}</span><button class="icon-button danger" @click="deleteProjectSource(String(source.id))">移除</button></article>
          <p class="muted">项目聊天</p>
          <button v-for="item in rows((data as ResourceRecord).chats)" :key="String(item.id)" class="resource-row" @click="router.push({ name: 'project-chat', params: { projectId, id: String(item.id) } })">
            <strong>{{ recordTitle(item) }}</strong><span>{{ display(item.updatedAt || item.createdAt) }}</span>
          </button>
        </div>
        <div v-else-if="page === 'projects'" class="resource-list">
          <button v-for="item in rows((data as ResourceRecord)?.projects)" :key="String(item.id)" class="resource-row" @click="router.push({ name: 'project', params: { projectId: String(item.id) } })">
            <strong>{{ recordTitle(item) }}</strong><span>{{ display(item.updatedAt || item.createdAt) }}</span>
          </button>
          <p v-if="!rows((data as ResourceRecord)?.projects).length" class="muted">还没有项目，创建一个项目开始吧。</p>
        </div>
        <div v-else-if="page === 'documents'" class="resource-list">
          <nav class="breadcrumbs"><button @click="openFolder(null)">根目录</button><template v-for="folder in folderBreadcrumbs" :key="String(folder.id)"><span>/</span><button @click="openFolder(String(folder.id))">{{ recordTitle(folder) }}</button></template></nav>
          <div v-for="item in visibleLibraryItems" :key="String(item.id)" class="library-row">
            <button v-if="item.kind === 'folder'" class="library-name" @click="openFolder(String(item.id))"><span class="library-icon">📁</span>{{ recordTitle(item) }}</button>
            <a v-else class="library-name" :href="'/api/library/' + encodeURIComponent(String(item.id))" target="_blank" rel="noopener noreferrer"><span class="library-icon">📄</span>{{ recordTitle(item) }}</a>
            <span class="library-meta">{{ display(item.contentType) }} · {{ display(item.size) }}</span>
            <button class="icon-button" @click="renameLibraryItem(item)">重命名</button>
          </div>
          <p v-if="!visibleLibraryItems.length" class="muted">此文件夹为空。</p>
        </div>
        <div v-else-if="page === 'skills'" class="resource-list">
          <h2>已启用 Skills</h2>
          <article v-for="item in rows((data as ResourceRecord).active)" :key="String(item.name)" class="resource-card">
            <strong>{{ recordTitle(item) }}</strong><p class="muted">{{ display(item.description) }}</p>
            <small>{{ display(item.version || item.path || item.source) }}</small>
          </article>
          <p v-if="!rows((data as ResourceRecord).active).length" class="muted">当前没有已启用的 Skills。</p>
          <h2>技能目录</h2>
          <article v-for="item in rows((data as ResourceRecord).catalog)" :key="String(item.name)" class="resource-card">
            <strong>{{ recordTitle(item) }}</strong><p class="muted">{{ display(item.description) }}</p>
            <small>{{ display(item.category) }} · {{ display(item.source) }} · v{{ display(item.version) }}</small>
            <p class="muted">{{ Array.isArray(item.capabilities) ? item.capabilities.join(" · ") : "" }}</p>
          </article>
        </div>
        <div v-else-if="page === 'admin' && route.path === '/admin'" class="admin-links">
          <RouterLink v-for="item in [{label:'模型与供应商',to:'/admin/models'},{label:'数据管理',to:'/admin/data'},{label:'成员管理',to:'/admin/members'},{label:'组织架构',to:'/admin/organization'},{label:'角色权限',to:'/admin/roles'},{label:'对话记录',to:'/admin/conversations'},{label:'沙箱管理',to:'/admin/sandboxes'},{label:'沙箱设置',to:'/admin/sandbox-settings'},{label:'Skills 管理',to:'/admin/skills'},{label:'Token 统计',to:'/admin/token-statistics'},{label:'MCP 服务',to:'/admin/tools'},{label:'搜索设置',to:'/admin/settings'},{label:'上传设置',to:'/admin/upload-settings'},{label:'Pi Packages',to:'/admin/pi-packages'}]" :key="item.to" class="resource-card" :to="item.to">{{ item.label }} →</RouterLink>
          <pre class="resource-json">{{ JSON.stringify(data, null, 2) }}</pre>
        </div>
        <div v-else-if="page === 'admin'" class="resource-list">
          <form v-if="route.path === '/admin/sandbox-settings'" class="task-create" @submit.prevent="saveSandboxSettings">
            <h2>沙箱资源限制</h2><label>CPU 核数<input v-model.number="sandboxCpu" type="number" min="0.25" max="32" step="0.25" required /></label><label>内存 MB<input v-model.number="sandboxMemory" type="number" min="512" max="32768" step="128" required /></label><button class="send-button">保存沙箱设置</button>
          </form>
          <form v-else-if="route.path === '/admin/upload-settings'" class="task-create" @submit.prevent="saveUploadSettings">
            <h2>上传限制</h2><label>单文件最大大小（MB）<input v-model.number="uploadMaxSize" type="number" min="1" max="100" step="1" required /></label><button class="send-button">保存上传设置</button>
          </form>
          <form v-else-if="route.path === '/admin/members'" class="task-create" @submit.prevent="createAdminResource">
            <h2>添加成员</h2><label>姓名<input v-model="memberName" required /></label><label>邮箱<input v-model="memberEmail" type="email" required /></label><label>初始密码<input v-model="memberPassword" type="password" minlength="6" required /></label><label>角色<select v-model="memberRole"><option value="member">成员</option><option value="admin">管理员</option></select></label><button class="send-button">创建成员</button>
          </form>
          <form v-else-if="route.path === '/admin/organization'" class="task-create" @submit.prevent="createAdminResource">
            <h2>添加部门</h2><label>部门名称<input v-model="departmentName" maxlength="128" required /></label><button class="send-button">创建部门</button>
          </form>
          <form v-else-if="route.path === '/admin/roles'" class="task-create" @submit.prevent="createAdminResource">
            <h2>创建角色</h2><label>角色名称<input v-model="roleName" required /></label><label>描述<textarea v-model="roleDescription" rows="2" /></label><button class="send-button">创建角色</button>
          </form>
          <form v-else-if="route.path === '/admin/tools'" class="task-create" @submit.prevent="createAdminResource">
            <h2>添加 MCP 服务</h2><label>服务名称<input v-model="mcpName" pattern="[a-z0-9][a-z0-9-]{0,63}" required /></label><label>传输方式<select v-model="mcpTransport"><option value="http">HTTP</option><option value="stdio">STDIO</option></select></label><label v-if="mcpTransport === 'http'">服务 URL<input v-model="mcpUrl" type="url" placeholder="https://..." required /></label><label v-else>启动命令<input v-model="mcpCommand" required /></label><label>描述<input v-model="mcpDescription" maxlength="1024" /></label><button class="send-button">添加服务</button>
          </form>
          <article v-for="(item, index) in rows(data)" :key="String(item.id || item.name || index)" class="resource-card">
            <strong>{{ recordTitle(item) }}</strong>
            <p v-for="(value, key) in item" :key="String(key)" class="resource-field"><span>{{ key }}</span>{{ display(value) }}</p>
            <div v-if="route.path === '/admin/sandboxes'" class="task-actions"><button class="icon-button" @click="sandboxAction(item, 'renew')">续期</button><button class="icon-button danger" @click="sandboxAction(item, 'destroy')">销毁</button></div>
            <div v-if="route.path === '/admin/members'" class="task-actions"><button class="icon-button" @click="memberAction(item, 'toggle')">{{ item.status === 'enabled' ? '停用' : '启用' }}</button><button class="icon-button danger" @click="memberAction(item, 'delete')">删除成员</button></div>
            <div v-if="route.path === '/admin/organization'" class="task-actions"><button class="icon-button" @click="departmentAction(item, 'rename')">重命名</button><button class="icon-button danger" @click="departmentAction(item, 'delete')">删除部门</button></div>
            <div v-if="route.path === '/admin/roles' && item.type !== 'system'" class="task-actions"><button class="icon-button" @click="roleAction(item, 'rename')">重命名</button><button class="icon-button danger" @click="roleAction(item, 'delete')">删除角色</button></div>
            <div v-if="route.path === '/admin/tools'" class="task-actions"><button class="icon-button" @click="mcpAction(item, 'toggle')">{{ item.enabled ? '停用' : '启用' }}</button><button class="icon-button danger" @click="mcpAction(item, 'delete')">删除服务</button></div>
          </article>
          <pre v-if="!rows(data).length && data" class="resource-json">{{ JSON.stringify(data, null, 2) }}</pre>
        </div>
        <div v-else-if="page === 'tasks'" class="resource-list">
          <article v-for="(item, index) in rows(data)" :key="String(item.id || index)" class="resource-card">
            <strong>{{ recordTitle(item) }}</strong>
            <p v-for="(value, key) in item" :key="String(key)" class="resource-field"><span>{{ key }}</span>{{ display(value) }}</p>
            <div class="task-actions"><button class="icon-button" @click="taskAction(item, item.enabled ? 'pause' : 'resume')">{{ item.enabled ? "暂停" : "恢复" }}</button><button class="icon-button" @click="taskAction(item, 'run')">立即运行</button><button class="icon-button danger" @click="taskAction(item, 'delete')">删除</button></div>
          </article>
          <p v-if="!rows(data).length" class="muted">还没有定时任务。</p>
        </div>
        <div v-else class="resource-list">
          <article v-for="(item, index) in rows(data)" :key="String(item.id || item.name || index)" class="resource-card">
            <strong>{{ recordTitle(item) }}</strong>
            <p v-for="(value, key) in item" :key="String(key)" class="resource-field"><span>{{ key }}</span>{{ display(value) }}</p>
          </article>
          <pre v-if="!rows(data).length && data" class="resource-json">{{ JSON.stringify(data, null, 2) }}</pre>
        </div>
      </section>
    </main>
  </div>
</template>
