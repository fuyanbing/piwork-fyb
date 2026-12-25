<script setup lang="ts">
import { computed, ref } from "vue";
import { ElPopover } from "element-plus";
import {
  ChevronUp,
  Settings,
  Shield,
  LogOut,
  Moon,
  Sun,
  Languages,
} from "lucide-vue-next";
import { useRouter } from "vue-router";
import { useSessionStore } from "../stores/session";
import { useChatStore } from "../stores/chat";
import { useProjects } from "../stores/projects";
import { locale, theme, t } from "../i18n";
defineProps<{ collapsed?: boolean }>();
const session = useSessionStore(),
  router = useRouter(),
  chat = useChatStore(),
  projects = useProjects();
const user = computed(() => session.profile || session.user);
const name = computed(
  () => user.value?.name || user.value?.email?.split("@")[0] || "",
);
const open = ref(false);
async function signOut() {
  await session.signOut();
  chat.abortController?.abort();
  chat.$reset();
  projects.$reset();
  await router.replace("/login");
}
</script>
<template>
  <ElPopover
    v-model:visible="open"
    placement="top-start"
    trigger="click"
    :width="236"
    :show-arrow="false"
  >
    <template #reference
      ><button
        class="flex h-10 w-full items-center gap-2.5 rounded-lg px-2 hover:bg-sidebar-accent"
        :title="name"
      >
        <img
          v-if="user?.image"
          :src="user.image"
          class="size-7 rounded-full object-cover"
          alt=""
        /><span
          v-else
          class="grid size-7 shrink-0 place-items-center rounded-full bg-[#dfebfc] text-sm font-medium text-[#2358a2]"
          >{{ name.slice(0, 1).toUpperCase() }}</span
        ><span v-if="!collapsed" class="min-w-0 flex-1 truncate text-left">{{
          name
        }}</span
        ><ChevronUp v-if="!collapsed" :size="14" /></button
    ></template>
    <div @click="open = false">
      <div class="truncate px-3 py-2 text-xs text-muted-foreground">
        {{ user?.email }}
      </div>
      <RouterLink to="/settings/profile" class="item"
        ><Settings />{{ t("profile.settings") }}</RouterLink
      >
      <RouterLink
        v-if="session.profile?.role === 'admin'"
        to="/admin"
        class="item"
        ><Shield />{{ t("chat.admin") }}</RouterLink
      >
      <button class="item" @click="locale = locale === 'zh' ? 'en' : 'zh'">
        <Languages />{{ locale === "zh" ? "English" : "中文" }}
      </button>
      <button class="item" @click="theme = theme === 'dark' ? 'light' : 'dark'">
        <component :is="theme === 'dark' ? Sun : Moon" />{{
          t(
            theme === "dark"
              ? "chat.switchToLightMode"
              : "chat.switchToDarkMode",
          )
        }}
      </button>
      <hr class="my-1" />
      <button class="item" @click="signOut">
        <LogOut />{{ t("chat.signOut") }}
      </button>
    </div>
  </ElPopover>
</template>
