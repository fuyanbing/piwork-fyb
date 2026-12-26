<script setup lang="ts">
import { computed, ref } from "vue";
import { ElPopover } from "element-plus";
import {
  ChevronUp,
  Settings2,
  UserRound,
  ArrowLeft,
  LogOut,
  Moon,
  Sun,
} from "lucide-vue-next";
import { useRouter } from "vue-router";
import { useSessionStore } from "../stores/session";
import { useChatStore } from "../stores/chat";
import { useProjects } from "../stores/projects";
import { isDark, theme, t } from "../i18n";
defineProps<{ collapsed?: boolean; admin?: boolean }>();
const session = useSessionStore(),
  router = useRouter(),
  chat = useChatStore(),
  projects = useProjects();
const user = computed(() => session.profile || session.user);
const name = computed(
  () => user.value?.name || user.value?.email?.split("@")[0] || "",
);
const open = ref(false);
const failedImage = ref<string>();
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
        class="flex h-8 w-full items-center gap-2 rounded-md text-sm text-sidebar-accent-foreground hover:text-sidebar-foreground"
        :class="[
          collapsed ? 'justify-center' : 'px-2',
          open && 'bg-sidebar-accent',
        ]"
        :title="name"
      >
        <img
          v-if="user?.image && failedImage !== user.image"
          @error="failedImage = user?.image ?? undefined"
          :src="user.image"
          class="size-7 rounded-full object-cover"
          alt=""
        /><span
          v-else
          class="grid size-7 shrink-0 place-items-center rounded-full bg-primary/12 text-xs font-medium text-primary"
          >{{ Array.from(name)[0]?.toUpperCase() }}</span
        ><span v-if="!collapsed" class="min-w-0 flex-1 truncate text-left">{{
          name
        }}</span
        ><ChevronUp
          v-if="!collapsed"
          class="ml-auto text-sidebar-foreground/50"
          :size="14"
        /></button
    ></template>
    <div
      class="[&_.item_svg]:size-3.5 [&_.item]:gap-2 [&_.item]:min-h-8 [&_.item]:py-1.5"
      @click="open = false"
    >
      <RouterLink v-if="admin" to="/" class="item"
        ><ArrowLeft />{{ t("common.backToApp") }}</RouterLink
      >
      <RouterLink
        v-else-if="session.profile?.role === 'admin'"
        to="/admin"
        class="item"
        ><Settings2 />{{ t("chat.admin") }}</RouterLink
      >
      <RouterLink to="/settings/profile" class="item"
        ><UserRound />{{ t("profile.title") }}</RouterLink
      >
      <hr class="my-1" />
      <button class="item" @click="theme = isDark ? 'light' : 'dark'">
        <component :is="isDark ? Sun : Moon" />{{
          t(isDark ? "chat.switchToLightMode" : "chat.switchToDarkMode")
        }}
      </button>
      <hr class="my-1" />
      <button class="item" @click="signOut">
        <LogOut />{{ t("chat.signOut") }}
      </button>
    </div>
  </ElPopover>
</template>
