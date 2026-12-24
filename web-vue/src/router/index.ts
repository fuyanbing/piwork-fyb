import { createRouter, createWebHistory } from "vue-router";
import { useSessionStore } from "../stores/session";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", name: "login", component: () => import("../views/LoginView.vue"), meta: { public: true } },
    { path: "/chat/:id?", name: "chat", component: () => import("../views/AppView.vue") },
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
