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
  UserRound,
  X,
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
      ["title", "/settings/profile", UserRound],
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
            .includes(query.value.trim().toLowerCase()),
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
  <div
    class="openai-admin"
    :class="{
      'user-settings max-md:flex-col max-md:overflow-y-auto!':
        !route.meta.admin,
    }"
  >
    <button
      v-if="mobile"
      class="fixed inset-0 z-30 bg-black/40 md:hidden"
      :aria-label="t('common.close')"
      @click="mobile = false"
    />
    <aside
      class="flex shrink-0 flex-col border-sidebar-border bg-sidebar px-3 pt-3 text-sidebar-foreground md:w-[260px] md:border-r"
      :class="
        route.meta.admin
          ? [
              'fixed inset-y-0 z-40 w-[min(88vw,260px)] md:static',
              !mobile && 'max-md:hidden',
            ]
          : 'pb-3 max-md:border-b'
      "
    >
      <div
        class="flex shrink-0 items-center justify-between"
        :class="route.meta.admin ? 'mb-1' : 'mb-6'"
      >
        <RouterLink
          to="/"
          class="group flex min-h-10 flex-1 items-center gap-3 rounded-[10px] px-3 text-sm text-foreground hover:bg-sidebar-accent/65"
        >
          <ArrowLeft
            class="size-[18px] text-muted-foreground transition group-hover:-translate-x-0.5 group-hover:text-foreground"
          />
          {{
            t(route.meta.admin ? "adminSidebar.backToApp" : "common.backToApp")
          }}
        </RouterLink>
        <button
          v-if="route.meta.admin"
          class="icon md:hidden!"
          :aria-label="t('adminSidebar.closeManagementNavigation')"
          @click="mobile = false"
        >
          <X class="size-[18px]!" />
        </button>
      </div>
      <div v-if="route.meta.admin" class="relative mb-3 shrink-0">
        <Search
          class="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          class="h-10 w-full rounded-xl bg-sidebar-accent/75 pl-10 pr-9 text-sm outline-none focus:bg-sidebar-accent [&::-webkit-search-cancel-button]:hidden"
          v-model="query"
          :aria-label="t('adminSidebar.searchManagement')"
          :placeholder="t('adminSidebar.searchSettings')"
        />
        <button
          v-if="query"
          class="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-md hover:bg-background/70"
          :aria-label="t('adminSidebar.clearSearch')"
          @click="query = ''"
        >
          <X :size="14" />
        </button>
      </div>
      <nav
        class="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        :class="{ 'pb-5': route.meta.admin }"
        :aria-label="
          t(
            route.meta.admin
              ? 'adminSidebar.systemManagementNavigation'
              : 'profile.settings',
          )
        "
      >
        <section v-for="g in groups" :key="g.label" class="mt-5 first:mt-0">
          <h3
            class="text-muted-foreground"
            :class="
              route.meta.admin
                ? 'mb-1.5 px-2 text-[13px] font-medium leading-5'
                : 'mb-3 text-xs'
            "
          >
            {{ g.label }}
          </h3>
          <div
            class="flex"
            :class="
              route.meta.admin
                ? 'flex-col gap-0.5'
                : 'gap-1 md:flex-col max-md:flex-wrap'
            "
          >
            <RouterLink
              v-for="l in g.links"
              :key="l.to"
              :to="l.to"
              :aria-current="active === l.to ? 'page' : undefined"
              class="group flex items-center gap-3 px-3 text-sm transition-colors"
              :class="
                route.meta.admin
                  ? [
                      'min-h-10 rounded-[10px]',
                      active === l.to
                        ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                        : 'hover:bg-sidebar-accent/65',
                    ]
                  : [
                      'rounded-lg py-3',
                      active === l.to
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-accent',
                    ]
              "
            >
              <component
                :is="l.icon"
                :class="
                  route.meta.admin
                    ? [
                        'size-[18px] group-hover:text-foreground',
                        active === l.to
                          ? 'text-foreground'
                          : 'text-muted-foreground',
                      ]
                    : 'size-5'
                "
                aria-hidden="true"
              />
              <span class="truncate">{{ l.label }}</span>
            </RouterLink>
          </div>
        </section>
        <p v-if="!groups.length" class="muted py-6 text-center">
          {{ t("adminSidebar.noMatchingSettings") }}
        </p>
      </nav>
      <div v-if="route.meta.admin" class="py-3"><UserMenu admin /></div>
    </aside>
    <div
      class="min-w-0 flex-1"
      :class="route.meta.admin ? 'overflow-auto' : 'md:overflow-auto'"
    >
      <header
        v-if="route.meta.admin"
        class="flex h-14 items-center gap-2 border-b bg-background px-4 md:hidden"
      >
        <button
          class="icon"
          :aria-label="t('adminSidebar.openManagementNavigation')"
          @click="mobile = true"
        >
          <Menu class="size-5!" />
        </button>
        <span class="text-sm font-medium">{{
          t("adminSidebar.systemManagement")
        }}</span>
        <RouterLink to="/" class="ml-auto text-sm text-muted-foreground">{{
          t("adminSidebar.backToApp")
        }}</RouterLink>
      </header>
      <main
        class="mx-auto w-full min-w-0 max-w-[1600px]"
        :class="
          route.meta.admin
            ? 'p-4 md:p-8'
            : 'px-5 py-8 sm:px-8 md:px-10 md:py-14 lg:px-12 lg:py-16'
        "
      >
        <RouterView v-if="route.meta.admin" /><slot v-else />
      </main>
    </div>
  </div>
</template>
