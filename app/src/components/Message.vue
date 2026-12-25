<script setup lang="ts">
import { computed } from "vue";
import {
  Copy,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Pencil,
  FileText,
  ChevronRight,
  Globe,
} from "lucide-vue-next";
import { documentResult } from "../api/artifacts";
import { collectSources } from "../api/sources";
import { markdown } from "../composables/markdown";
import type { ChatMessage, MessagePart, ChatSource } from "../types/chat";
import { useChatStore } from "../stores/chat";
import { t } from "../i18n";
import { copy } from "../composables/actions";
import { fileIcon } from "../types/library";
const props = defineProps<{
  message: ChatMessage;
  last: boolean;
  readonly?: boolean;
}>();
defineEmits<{
  edit: [message: ChatMessage];
  retry: [];
  sources: [items: ChatSource[]];
}>();
const chat = useChatStore();
const user = computed(() => props.message.role === "user");
const vote = computed(
  () => chat.votes.find((v) => v.messageId === props.message.id)?.isUpvoted,
);
const text = computed(() =>
  props.message.parts
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("\n"),
);
const sources = computed(() => collectSources(props.message.parts));
function file(p: MessagePart) {
  const f: Record<string, unknown> = p.data || p;
  const url = String(f.url || "");
  return {
    name: String(f.filename || f.name || t("chat.attachment")),
    url: /^(?:\/api\/files\/|https?:\/\/)/i.test(url) ? url : "",
    image: /^image\/(jpeg|webp|gif|png)$/.test(
      String(f.mediaType || f.contentType),
    ),
  };
}
</script>
<template>
  <article
    class="group mb-8 min-w-0 text-[15px] leading-6"
    :class="user && 'flex flex-col items-end'"
  >
    <template v-for="(p, i) in message.parts" :key="i">
      <div
        class="max-w-[82%] whitespace-pre-wrap rounded-2xl rounded-br-lg bg-[var(--chat-accent-soft)] px-4 py-3 [overflow-wrap:anywhere]"
        v-if="user && p.type === 'text'"
      >
        {{ p.text }}
      </div>
      <div
        v-else-if="p.type === 'text'"
        class="prose prose-sm dark:prose-invert my-3 max-w-none text-[15px] leading-6 text-foreground [overflow-wrap:anywhere] prose-a:text-link prose-pre:overflow-x-auto"
        v-html="markdown(p.text)"
      />
      <details
        v-else-if="p.type === 'reasoning'"
        class="my-3 text-sm text-muted-foreground"
      >
        <summary>
          {{
            p.state === "streaming"
              ? t("reasoning.thinking")
              : p.durationMs
                ? t("reasoning.thoughtFor", {
                    duration: Math.round(p.durationMs / 1000),
                  })
                : t("reasoning.stepsLabel")
          }}
        </summary>
        <div class="mt-2 whitespace-pre-wrap border-l pl-4">{{ p.text }}</div>
      </details>
      <a
        v-else-if="
          (p.type === 'file' || p.type === 'data-delivered-file') && file(p).url
        "
        :href="file(p).url"
        target="_blank"
        rel="noopener noreferrer"
        class="my-2 inline-flex max-w-full flex-col items-center gap-2 rounded-xl border bg-muted/60 p-3 text-xs"
      >
        <img
          v-if="file(p).image"
          class="max-h-64 max-w-full rounded-lg"
          :src="file(p).url"
          :alt="file(p).name"
        />
        <img
          v-else-if="fileIcon(file(p).name)"
          class="size-9"
          :src="fileIcon(file(p).name)"
          alt=""
        /><FileText v-else />
        <span class="max-w-[200px] truncate">{{ file(p).name }}</span></a
      >
      <button
        v-else-if="documentResult(p)"
        class="btn my-3 max-w-full"
        @click="chat.artifact = documentResult(p)"
      >
        <FileText /><span class="truncate">{{ documentResult(p)?.title }}</span
        ><ChevronRight />
      </button>
      <div
        v-else-if="p.type.startsWith('tool-') || p.type === 'dynamic-tool'"
        class="panel my-3 p-4 text-sm"
      >
        <details>
          <summary>{{ p.toolName || p.type }}</summary>
          <pre class="max-h-64 overflow-auto whitespace-pre-wrap">{{
            p.input || p.inputText
          }}</pre>
          <pre
            v-if="p.output || p.errorText"
            class="max-h-64 overflow-auto whitespace-pre-wrap"
            >{{ p.output || p.errorText }}</pre>
        </details>
        <div
          v-if="
            !readonly &&
            !chat.isReadonly &&
            p.state === 'approval-requested' &&
            p.toolCallId
          "
          class="toolbar mt-3"
        >
          <button
            class="btn solid"
            :disabled="chat.isBusy"
            @click="chat.respondToolApproval(p.toolCallId, true)"
          >
            {{ t("chat.allow") }}</button><button
            class="btn"
            :disabled="chat.isBusy"
            @click="chat.respondToolApproval(p.toolCallId, false)"
          >
            {{ t("chat.deny") }}
          </button>
        </div>
      </div>
      <div class="muted my-2" v-else-if="p.type === 'data-web-search'">
        {{
          t("chat.webSearch." + p.data?.status, {
            count: Number(p.data?.sourceCount || 0),
          })
        }}
      </div>
    </template>
    <button
      v-if="sources.length"
      class="mt-2 flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-[13px]"
      @click="$emit('sources', sources)"
    >
      <Globe :size="15" />{{ t("chat.sourceCount", { count: sources.length })
      }}<ChevronRight :size="14" />
    </button>
    <div
      v-if="!readonly && message.id && !chat.isBusy"
      class="mt-1 flex"
      :class="
        user &&
        'md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100'
      "
    >
      <button
        v-if="text"
        class="icon"
        :title="t('chat.copy')"
        @click="copy(text)"
      >
        <Copy />
      </button>
      <button
        v-if="user && chat.isOwner"
        class="icon"
        :title="t('chat.edit')"
        @click="$emit('edit', message)"
      >
        <Pencil />
      </button>
      <template v-if="!user && !chat.isReadonly">
        <button
          class="icon"
          :class="vote === true && 'text-link!'"
          :title="t('chat.upvote')"
          @click="chat.voteMessage(message.id, 'up')"
        >
          <ThumbsUp />
        </button>
        <button
          class="icon"
          :class="vote === false && 'text-link!'"
          :title="t('chat.downvote')"
          @click="chat.voteMessage(message.id, 'down')"
        >
          <ThumbsDown />
        </button>
        <button
          v-if="last && chat.isOwner"
          class="icon"
          :title="t('common.retry')"
          @click="$emit('retry')"
        >
          <RotateCcw />
        </button>
      </template>
    </div>
  </article>
</template>
<style scoped>
.prose :deep(table) {
  display: block;
  overflow: auto;
}
.prose :deep(img) {
  max-height: 400px;
}
</style>
