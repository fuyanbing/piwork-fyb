<script setup lang="ts">
import { t } from "../i18n";
const page = defineModel<number>({ required: true });
defineProps<{ total: number; size: number }>();
</script>
<template>
  <div class="toolbar justify-end p-3">
    <small class="mr-auto">{{
      t("conversations.total", { count: total })
    }}</small
    ><button class="btn" :disabled="page <= 1" @click="page--">
      {{ t("conversations.previous") }}</button
    ><span>{{ page }} / {{ Math.max(1, Math.ceil(total / size)) }}</span
    ><button class="btn" :disabled="page * size >= total" @click="page++">
      {{ t("conversations.next") }}
    </button>
  </div>
</template>
