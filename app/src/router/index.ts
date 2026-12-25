import { createRouter, createWebHistory } from "vue-router";
import { useSessionStore } from "../stores/session";

const auth = () => import("../views/AuthView.vue");
const join = () => import("../views/JoinView.vue");
const chat = () => import("../views/ChatView.vue");
const projects = () => import("../views/ProjectsView.vue");
const skills = () => import("../views/SkillsView.vue");
const tools = () => import("../views/admin/Tools.vue");
const settings = () => import("../views/SettingsView.vue");
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", name: "login", component: auth, meta: { guest: true } },
    {
      path: "/register",
      name: "register",
      component: auth,
      meta: { guest: true },
    },
    {
      path: "/desktop-login",
      component: () => import("../views/DesktopLoginView.vue"),
    },

    { path: "/profile", redirect: "/settings/profile" },
    { path: "/settings", redirect: "/settings/profile" },
    { path: "/settings/:section(profile|security|usage)", component: settings },
    {
      path: "/",
      component: () => import("../components/Workspace.vue"),
      children: [
        { path: "chat/:id/join", component: join },
        { path: "projects/:projectId/join", component: join },
        { path: "", name: "home", component: chat },
        { path: "chat/:id", name: "chat", component: chat },
        { path: "chat", redirect: "/" },
        { path: "projects", component: projects },
        { path: "projects/:projectId", component: projects },
        {
          path: "projects/:projectId/chat/:id",
          name: "project-chat",
          component: chat,
        },
        {
          path: "documents",
          component: () => import("../views/DocumentsView.vue"),
        },
        { path: "skills", component: skills },
        {
          path: "scheduled-tasks",
          component: () => import("../views/TasksView.vue"),
        },
      ],
    },
    {
      path: "/admin",
      component: () => import("../components/AdminShell.vue"),
      meta: { admin: true },
      children: [
        { path: "", component: () => import("../views/admin/Overview.vue") },
        {
          path: "models",
          component: () => import("../views/admin/Models.vue"),
        },
        { path: "skills", component: skills },
        {
          path: "organization",
          component: () => import("../views/admin/Organization.vue"),
        },
        { path: "members", redirect: "/admin/organization?view=members" },
        { path: "roles", redirect: "/admin/organization?view=permissions" },
        { path: "tools", component: tools },
        { path: "pi-packages", redirect: "/admin/tools?view=pi-plugins" },
        {
          path: "conversations",
          component: () => import("../views/admin/Conversations.vue"),
        },
        {
          path: "token-statistics",
          component: () => import("../views/admin/Tokens.vue"),
        },
        {
          path: "sandboxes",
          component: () => import("../views/admin/Sandboxes.vue"),
        },
        {
          path: "sandbox-settings",
          component: () => import("../views/admin/SandboxSettings.vue"),
        },
        {
          path: "settings",
          component: () => import("../views/admin/General.vue"),
        },
        { path: "upload-settings", redirect: "/admin/settings" },
        { path: "search-settings", redirect: "/admin/tools?view=search" },
        { path: "data", component: () => import("../views/admin/Data.vue") },
      ],
    },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});
router.beforeEach(async (to) => {
  const session = useSessionStore();
  if (to.meta.guest) return true;
  try {
    await session.load();
  } catch {
    return { name: "login", query: { callbackUrl: to.fullPath } };
  }
  if (!session.isAuthenticated)
    return { name: "login", query: { callbackUrl: to.fullPath } };
  if (!session.profile) await session.loadProfile();
  if (to.meta.admin && session.profile?.role !== "admin")
    return "/settings/profile";
});
