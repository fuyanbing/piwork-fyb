<script setup lang="ts">
import { ref, computed } from "vue";
import { ElDialog } from "element-plus";
import { useResource, request, copy } from "../composables/actions";
import type { Participant } from "../types/chat";
import { t, date } from "../i18n";
import State from "./State.vue";
const props = defineProps<{ id: string; project?: boolean }>();
defineEmits<{ close: [] }>();
const key = props.project ? "projectId" : "chatId";
const path = props.project ? "/projects" : "/chat";
const api = "/api" + path + "/share";
const { data, error, loading, load } = useResource<{
  isOwner: boolean;
  members: Participant[];
  collaborators: Participant[];
  invite?: { expiresAt: string };
}>(() => api + "?" + key + "=" + encodeURIComponent(props.id), {
  isOwner: false,
  members: [],
  collaborators: [],
});
const selected = ref<string[]>([]),
  filter = ref(""),
  url = ref(""),
  busy = ref(false);
const members = computed(() =>
  data.value.members.filter(
    (m) =>
      !data.value.collaborators.some((c) => c.userId === m.userId) &&
      [m.name, m.title]
        .join(" ")
        .toLowerCase()
        .includes(filter.value.toLowerCase()),
  ),
);
async function update(
  action: "add" | "remove" | "link" | "revoke",
  userId?: string,
) {
  busy.value = true;
  try {
    if (action === "add" || action === "link") {
      const result = await request<{ token?: string }>(api, "POST", {
        [key]: props.id,
        memberIds: action === "add" ? selected.value : [],
        regenerate: action === "link",
      });
      if (result.token)
        url.value =
          location.origin +
          path +
          "/" +
          props.id +
          "/join?t=" +
          encodeURIComponent(result.token);
      selected.value = [];
    } else {
      await request(
        api +
          "?" +
          new URLSearchParams({
            [key]: props.id,
            ...(userId ? { userId } : { invite: "1" }),
          }),
        "DELETE",
      );
      if (!userId) url.value = "";
    }
    await load();
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <ElDialog
    :model-value="true"
    @close="$emit('close')"
    :title="
      t(project ? 'chat.shareDialog.projectTitle' : 'chat.shareDialog.title')
    "
  >
    <State :loading="loading" :error="error" @retry="load">
      <p class="muted">
        {{
          t(
            project
              ? "chat.shareDialog.projectDescription"
              : "chat.shareDialog.description",
          )
        }}
      </p>
      <section v-if="data.isOwner" class="mt-5 grid gap-3">
        <input
          v-model="filter"
          class="field"
          :placeholder="t('chat.shareDialog.searchMembers')"
        />
        <div class="max-h-40 overflow-y-auto">
          <label v-for="m in members" :key="m.userId" class="item"
            ><input type="checkbox" v-model="selected" :value="m.userId" />{{
              m.name || t("chat.memberFallback")
            }}
            {{ m.title }}</label
          >
        </div>
        <button
          v-if="selected.length"
          class="btn solid"
          :disabled="busy"
          @click="update('add')"
        >
          {{ t("chat.shareDialog.addSelected", { count: selected.length }) }}
        </button>
        <strong>{{ t("chat.shareDialog.currentCollaborators") }}</strong>
        <div
          v-for="m in data.collaborators"
          :key="m.userId"
          class="flex justify-between"
        >
          {{ m.name || t("chat.memberFallback")
          }}<button
            :disabled="busy"
            class="danger"
            @click="update('remove', m.userId)"
          >
            {{ t("chat.shareDialog.remove") }}
          </button>
        </div>
        <p v-if="!data.collaborators.length" class="muted">
          {{ t("chat.shareDialog.noCollaborators") }}
        </p>
        <hr />
        <strong>{{ t("chat.shareDialog.linkSection") }}</strong>
        <p class="muted">
          {{
            data.invite
              ? t("chat.shareDialog.activeLinkHint", {
                  expiresAt: date(data.invite.expiresAt),
                })
              : t("chat.shareDialog.linkOnceNote")
          }}
        </p>
        <div class="toolbar">
          <button class="btn" :disabled="busy" @click="update('link')">
            {{
              t(
                data.invite
                  ? "chat.shareDialog.regenerateLink"
                  : "chat.shareDialog.generateLink",
              )
            }}</button
          ><button
            v-if="data.invite"
            class="btn danger"
            :disabled="busy"
            @click="update('revoke')"
          >
            {{ t("chat.shareDialog.revokeLink") }}
          </button>
        </div>
        <div class="flex gap-2" v-if="url">
          <input class="field" :value="url" readonly /><button
            class="btn solid"
            @click="copy(url)"
          >
            {{ t("common.copy") }}
          </button>
        </div>
      </section></State
    ></ElDialog
  >
</template>
