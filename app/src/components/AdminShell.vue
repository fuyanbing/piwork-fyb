<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute } from "vue-router";
import {
  ArrowLeft,
  BarChart3,
  Blocks,
  Brain,
  Building2,
  Container,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  Plug,
  Search,
  Settings,
  ShieldCheck,
  UsersRound,
  User,
  LockKeyhole,
} from "lucide-vue-next";
import { t } from "../i18n";
import UserMenu from "./UserMenu.vue";
const route = useRoute();
const query = ref(""),
  mobile = ref(false);
const items = [
  ["workspace", [["overview", "/admin", LayoutDashboard]]],
  [
    "agentResources",
    [
      ["skillManagement", "/admin/skills", Blocks],
      ["mcpServices", "/admin/tools?view=mcp", Plug],
      ["piPlugins", "/admin/tools?view=pi-plugins", Package],
      ["modelManagement", "/admin/models", Brain],
    ],
  ],
  [
    "organizationAndAccess",
    [
      ["organization", "/admin/organization", Building2],
      ["members", "/admin/organization?view=members", UsersRound],
      [
        "rolesAndPermissions",
        "/admin/organization?view=permissions",
        ShieldCheck,
      ],
    ],
  ],
  [
    "recordsAndStatistics",
    [
      ["conversationRecords", "/admin/conversations", MessageSquare],
      ["tokenStatistics", "/admin/token-statistics", BarChart3],
    ],
  ],
  [
    "runtimeAndSecurity",
    [
      ["sandboxManagement", "/admin/sandboxes", Container],
      ["sandboxConfiguration", "/admin/sandbox-settings", Settings],
    ],
  ],
  ["systemSettings", [["generalSettings", "/admin/settings", Settings]]],
] as const;
const account = [
  [
    "settings",
    [
      ["title", "/settings/profile", User],
      ["security", "/settings/security", LockKeyhole],
      ["usage", "/settings/usage", BarChart3],
    ],
  ],
] as const;
const groups = computed(() =>
  (route.meta.admin ? items : account)
    .map(([key, links]) => ({
      label: t((route.meta.admin ? "adminSidebar." : "profile.") + key),
      links: links
        .map(([name, to, icon]) => ({
          label: t(
            route.meta.admin
              ? "adminSidebar." + name
              : "profile." + (name === "security" ? "password" : name),
          ),
          to,
          icon,
          keywords: route.meta.admin
            ? t("adminSidebar." + name + "SearchKeywords")
            : "",
        }))
        .filter((l) =>
          (l.label + l.keywords)
            .toLowerCase()
            .includes(query.value.toLowerCase()),
        ),
    }))
    .filter((g) => g.links.length),
);
const active = computed(() =>
  route.path === "/admin/tools"
    ? route.path +
      "?view=" +
      (route.query.view === "mcp" || !route.query.view ? "mcp" : "pi-plugins")
    : route.path + (route.query.view ? "?view=" + route.query.view : ""),
);
watch(
  () => route.fullPath,
  () => {
    mobile.value = false;
  },
);
</script>
<template>
  <div class="openai-admin" :class="{ 'user-settings': !route.meta.admin }">
    <button
      v-if="mobile"
      class="fixed inset-0 z-30 bg-black/40 md:hidden"
      :aria-label="t('common.close')"
      @click="mobile = false"
    />
    <aside
      class="fixed inset-y-0 z-40 flex w-[260px] shrink-0 flex-col border-r bg-sidebar px-3 pt-3 text-sidebar-foreground md:static"
      :class="!mobile && 'max-md:hidden'"
    >
      <RouterLink
        to="/"
        class="item h-10 gap-3 text-foreground"
        :class="route.meta.admin ? 'mb-1' : 'mb-3'"
        ><ArrowLeft />{{ t("adminSidebar.backToApp") }}</RouterLink
      >
      <label
        v-if="route.meta.admin"
        class="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-sidebar-accent/70 px-3"
        ><Search :size="17" /><input
          type="search"
          class="w-full outline-none"
          v-model="query"
          :placeholder="t('adminSidebar.searchSettings')"
      /></label>
      <nav class="min-h-0 flex-1 overflow-y-auto pb-4">
        <section v-for="g in groups" :key="g.label" class="mt-4 first:mt-3">
          <h3
            class="mb-1.5 px-2 text-[13px] font-medium leading-5 text-muted-foreground"
          >
            {{ g.label }}
          </h3>
          <RouterLink
            v-for="l in g.links"
            :key="l.to"
            :to="l.to"
            class="item my-0.5 h-10 rounded-[10px] hover:bg-sidebar-accent/60"
            :class="
              active === l.to && 'bg-sidebar-accent font-medium text-foreground'
            "
            ><component :is="l.icon" />{{ l.label }}</RouterLink
          >
        </section>
        <p v-if="!groups.length" class="muted py-6 text-center">
          {{ t("adminSidebar.noMatchingSettings") }}
        </p>
      </nav>
      <div v-if="route.meta.admin" class="py-2"><UserMenu /></div>
    </aside>
    <div class="min-w-0 flex-1 overflow-auto">
      <header
        v-if="route.meta.admin"
        class="flex h-14 items-center gap-2 border-b bg-background px-4 md:hidden"
      >
        <button
          class="icon"
          :aria-label="t('admin.openManagementNavigation')"
          @click="mobile = true"
        >
          <Menu />
        </button>
        <span class="text-sm font-medium">{{
          t("admin.systemManagement")
        }}</span>
        <RouterLink to="/" class="ml-auto text-sm text-muted-foreground">{{
          t("adminSidebar.backToApp")
        }}</RouterLink>
      </header>
      <button
        v-else
        class="icon m-2 md:hidden!"
        :title="t('common.toggleSidebar')"
        @click="mobile = true"
      >
        <Menu />
      </button>
      <main class="mx-auto w-full min-w-0 max-w-[1600px] p-4 md:p-8">
        <RouterView v-if="route.meta.admin" /><slot v-else />
      </main>
    </div>
  </div>
</template>
