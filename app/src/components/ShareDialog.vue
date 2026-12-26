<script setup lang="ts">
import { Search, RefreshCw, Trash2, Copy } from "lucide-vue-next";
import { ref, computed, watch } from "vue";
import { ElDialog } from "element-plus";
import { useResource, request, copy, report } from "../composables/actions";
import type { Participant } from "../types/chat";
import { t, date } from "../i18n";
import State from "./State.vue";
export type ShareInvite = { id: string; url: string; expiresAt: string };
const invite = defineModel<ShareInvite>("invite");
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
  url = computed(() =>
    invite.value?.id === props.id &&
    Date.parse(invite.value.expiresAt) > Date.now()
      ? invite.value.url
      : "",
  ),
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
// Only the owner can mint links. Reuse the unexpired URL in this page instance.
watch(
  () => data.value.isOwner,
  (owner) => {
    if (owner && !url.value) void update("link").catch(report);
  },
  { once: true },
);
async function update(
  action: "add" | "remove" | "link" | "revoke",
  userId?: string,
) {
  if (busy.value) return;
  busy.value = true;
  try {
    if (action === "add" || action === "link") {
      const result = await request<{ token?: string; inviteExpiresAt: string }>(
        api,
        "POST",
        {
          [key]: props.id,
          memberIds: action === "add" ? selected.value : [],
          regenerate: action === "link" && !!(data.value.invite || url.value),
        },
      );
      if (result.token)
        invite.value = {
          id: props.id,
          expiresAt: result.inviteExpiresAt,
          url:
            location.origin +
            path +
            "/" +
            props.id +
            "/join?t=" +
            encodeURIComponent(result.token),
        };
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
      if (!userId) invite.value = undefined;
    }
    await load();
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <ElDialog
    width="520"
    modal-class="share-overlay"
    :model-value="true"
    @close="$emit('close')"
    :title="
      t(project ? 'chat.shareDialog.projectTitle' : 'chat.shareDialog.title')
    "
  >
    <State :loading="loading && !data.isOwner" :error="error" @retry="load">
      <p class="muted -mt-2 pr-8">
        {{
          t(
            project
              ? "chat.shareDialog.projectDescription"
              : "chat.shareDialog.description",
          )
        }}
      </p>
      <section v-if="data.isOwner" class="mt-5 grid gap-3">
        <h3 class="font-semibold">{{ t("chat.shareDialog.pickMembers") }}</h3>
        <label class="relative"
          ><Search
            :size="16"
            class="absolute left-2.5 top-2.5 text-muted-foreground"
          />
          <input
            v-model="filter"
            class="field rounded-[10px]! pl-8!"
            :placeholder="t('chat.shareDialog.searchMembers')"
          />
        </label>
        <div class="-mt-1 max-h-36 overflow-y-auto rounded-[14px] border">
          <p
            v-if="!members.length"
            class="px-3 py-4 text-[13px] text-muted-foreground"
          >
            {{ t("chat.shareDialog.noMembers") }}
          </p>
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
        <h3 class="mt-2 font-semibold">
          {{ t("chat.shareDialog.currentCollaborators") }}
          <small
            v-if="data.collaborators.length"
            class="ml-2 text-muted-foreground"
            >{{ data.collaborators.length }}</small
          >
        </h3>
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
        <p
          v-if="!data.collaborators.length"
          class="muted rounded-[14px] bg-muted/50 px-3 py-4"
        >
          {{ t("chat.shareDialog.noCollaborators") }}
        </p>
        <hr class="-mx-6 mt-2 mb-1" />
        <strong>{{ t("chat.shareDialog.linkSection") }}</strong>
        <div class="flex gap-2" v-if="url">
          <input
            class="field min-w-0 flex-1 font-mono text-xs"
            :aria-label="t('chat.shareDialog.linkSection')"
            :value="url"
            @focus="($event.target as HTMLInputElement).select()"
            readonly
          /><button class="btn solid" @click="copy(url)">
            <Copy />{{ t("chat.shareDialog.copyLink") }}
          </button>
        </div>
        <p v-if="!url" class="muted text-xs">
          {{
            data.invite
              ? t("chat.shareDialog.activeLinkHint", {
                  expiresAt: date(data.invite.expiresAt),
                })
              : t("chat.shareDialog.linkOnceNote")
          }}
        </p>
        <div class="toolbar justify-end">
          <button
            class="btn"
            :class="data.invite ? 'border-none' : 'solid'"
            :disabled="busy"
            @click="update('link')"
          >
            <RefreshCw />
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
            <Trash2 />{{ t("chat.shareDialog.revokeLink") }}
          </button>
        </div>
      </section></State
    ></ElDialog
  >
</template>
