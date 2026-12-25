<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElDialog } from "element-plus";
import { useRoute, useRouter } from "vue-router";
import { request } from "../composables/actions";
import { t } from "../i18n";
import State from "../components/State.vue";
type Preview = {
  valid: boolean;
  enabled: boolean;
  isMember?: boolean;
  title?: string;
  ownerImage?: string;
  ownerName?: string;
  messageCount?: number;
  participantCount?: number;
};
const route = useRoute(),
  router = useRouter();
const project = computed(() => !!route.params.projectId);
const id = computed(() => String(route.params.projectId || route.params.id));
const info = ref<Preview>(),
  loading = ref(false),
  error = ref(""),
  busy = ref("");
let sequence = 0;
async function load() {
  const current = ++sequence;
  error.value = "";
  loading.value = true;
  info.value = undefined;
  const token = route.query.t;
  try {
    if (typeof token !== "string" || !token) return;
    const result = await request<Preview>("/api/invitations", "POST", {
      id: id.value,
      kind: project.value ? "project" : "chat",
      token,
    });
    if (sequence === current) info.value = result;
  } catch {
    if (sequence === current) error.value = t("chat.join.actionFailed");
  } finally {
    if (sequence === current) loading.value = false;
  }
}
watch(() => route.fullPath, load, { immediate: true });
async function join(fork = false) {
  if (!info.value?.enabled || busy.value) return;
  if (!fork && info.value.isMember) return router.replace("/chat/" + id.value);
  busy.value = fork ? "fork" : "join";
  const current = sequence;
  try {
    const response = await request<{ chatId?: string }>(
      fork
        ? "/api/chat/fork"
        : project.value
          ? "/api/projects/share/join"
          : "/api/chat/share/join",
      "POST",
      {
        [project.value ? "projectId" : "chatId"]: id.value,
        token: route.query.t,
      },
    );
    if (current === sequence)
      await router.replace(
        project.value
          ? "/projects/" + id.value
          : "/chat/" + (response.chatId || id.value),
      );
  } catch {
    if (current === sequence)
      error.value = t(
        project.value ? "projects.joinFailed" : "chat.join.actionFailed",
      );
  } finally {
    busy.value = "";
  }
}
</script>
<template>
  <ElDialog
    modal-class="invite-overlay"
    :model-value="true"
    align-center
    width="512"
    @close="router.replace('/')"
  >
    <template #header>
      <h1 class="font-semibold truncate">
        {{
          loading
            ? t("common.loading")
            : info?.valid
              ? project
                ? t("projects.joinTitle")
                : info.title || t("chat.join.eyebrow")
              : t(
                  project
                    ? "projects.joinInvalidTitle"
                    : "chat.join.linkInvalidTitle",
                )
        }}
      </h1>
    </template>
    <State :error="error" :loading="loading" @retry="load">
      <p v-if="!info?.valid" class="muted">
        {{
          t(
            project
              ? "projects.joinInvalidDescription"
              : "chat.join.linkInvalidDescription",
          )
        }}
      </p>
      <template v-else-if="project">
        <p class="muted">{{ t("projects.joinDescription") }}</p>
        <button
          class="btn solid mt-4 w-full"
          :disabled="!!busy"
          @click="join()"
        >
          {{ t(busy ? "projects.joining" : "projects.joinAction") }}
        </button>
      </template>
      <p v-else-if="!info.enabled" class="muted">
        {{ t("chat.join.notEnabled") }}
      </p>
      <div v-else class="grid gap-3">
        <p class="muted">{{ t("chat.join.eyebrow") }}</p>
        <div
          class="flex items-center gap-3 rounded-xl border bg-muted/30 px-4 py-3"
        >
          <img
            v-if="info.ownerImage"
            :src="info.ownerImage"
            class="size-9 rounded-full"
            alt=""
          />
          <span
            v-else
            class="size-9 grid place-items-center text-white bg-blue-500 rounded-full"
            >{{ info.ownerName?.[0] || "?" }}</span
          >
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">
              {{ info.ownerName || t("chat.join.unknownOwner") }}
            </p>
            <small class="muted">{{ t("chat.join.ownerLabel") }}</small>
          </div>
          <div class="text-right muted text-xs">
            <p>
              {{
                t("chat.join.messageCount", { count: info.messageCount ?? 0 })
              }}
            </p>
            {{
              t("chat.join.participantCount", {
                count: info.participantCount ?? 1,
              })
            }}
          </div>
        </div>
        <p class="muted">
          {{
            t(
              info.isMember
                ? "chat.join.alreadyMember"
                : "chat.join.chooseHint",
            )
          }}
        </p>
        <div class="grid grid-cols-2 gap-3">
          <button
            class="btn bg-blue-500! text-white! hover:bg-blue-600!"
            :disabled="!!busy"
            @click="join()"
          >
            {{
              t(
                busy === "join"
                  ? "chat.join.joining"
                  : info.isMember
                    ? "chat.join.openChat"
                    : "chat.join.join",
              )
            }}
          </button>
          <button class="btn" :disabled="!!busy" @click="join(true)">
            {{ t(busy === "fork" ? "chat.join.forking" : "chat.join.fork") }}
          </button>
        </div>
        <small class="muted">{{ t("chat.join.forkHint") }}</small>
        <small class="muted border-t pt-4 mt-3">{{
          t("chat.join.inviteHint")
        }}</small>
      </div></State
    >
  </ElDialog>
</template>
