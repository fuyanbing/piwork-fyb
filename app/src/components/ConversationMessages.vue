<script setup lang="ts">
import { Bot, User } from "lucide-vue-next";
import { t } from "../i18n";
defineProps<{
  messages: { id: string; role: string; createdAt: string; text: string }[];
  preview?: boolean;
}>();
</script>
<template>
  <div class="flex flex-col gap-5">
    <p v-if="!messages.length" class="muted py-6 text-center">
      {{ t("conversations.noMessages") }}
    </p>
    <article v-for="m in messages" :key="m.id" class="flex gap-3">
      <span
        class="grid size-7 shrink-0 place-items-center rounded-full bg-muted"
        ><Bot v-if="m.role === 'assistant'" :size="16" class="text-link" /><User
          v-else
          :size="16"
          class="text-muted-foreground"
      /></span>
      <div class="min-w-0 flex-1">
        <div class="toolbar mb-1 text-xs">
          <span class="font-medium">{{
            m.role === "assistant"
              ? t("conversations.ai")
              : m.role === "user"
                ? t("conversations.user")
                : m.role
          }}</span>
          <time class="text-muted-foreground">{{
            m.createdAt.slice(0, 16).replace("T", " ")
          }}</time>
        </div>
        <p
          class="break-words text-[13px] leading-6"
          :class="preview ? 'line-clamp-2' : 'whitespace-pre-wrap'"
        >
          {{ m.text || t("conversations.nonText") }}
        </p>
      </div>
    </article>
  </div>
</template>
