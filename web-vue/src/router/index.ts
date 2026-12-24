import { createRouter, createWebHistory } from "vue-router";
import { useSessionStore } from "../stores/session";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", name: "login", component: () => import("../views/LoginView.vue"), meta: { public: true } },
    { path: "/register", name: "register", component: () => import("../views/RegisterView.vue"), meta: { public: true } },
    { path: "/desktop-login", name: "desktop-login", component: () => import("../views/DesktopLoginView.vue") },
    { path: "/settings/:section?", name: "settings", component: () => import("../views/SettingsView.vue") },
    { path: "/profile", redirect: { name: "settings", params: { section: "profile" } } },
    { path: "/chat/:id/join", name: "chat-join", component: () => import("../views/JoinChatView.vue") },
    { path: "/chat/:id?", name: "chat", component: () => import("../views/AppView.vue") },
    { path: "/projects/:projectId/join", name: "project-join", component: () => import("../views/JoinProjectView.vue") },
    { path: "/projects/:projectId/chat/:id", name: "project-chat", component: () => import("../views/AppView.vue") },
    { path: "/projects/:projectId", name: "project", component: () => import("../views/ResourceView.vue") },
    { path: "/projects", name: "projects", component: () => import("../views/ResourceView.vue") },
    { path: "/documents/:pathMatch(.*)*", name: "documents", component: () => import("../views/ResourceView.vue") },
    { path: "/skills", name: "skills", component: () => import("../views/ResourceView.vue") },
    { path: "/scheduled-tasks", name: "scheduled-tasks", component: () => import("../views/ResourceView.vue") },
    { path: "/admin/:pathMatch(.*)*", name: "admin", component: () => import("../views/ResourceView.vue") },
    { path: "/:pathMatch(.*)*", name: "app", component: () => import("../views/AppView.vue") },
  ],
});
router.beforeEach(async (to) => {
  if (to.meta.public) return true;
  const session = useSessionStore();
  await session.load();
  if (!session.isAuthenticated) return { name: "login", query: { callbackUrl: to.fullPath } };
  return true;
});
export { router };
