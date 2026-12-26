<script setup lang="ts">
import { computed, ref } from "vue";
import { Bot } from "lucide-vue-next";
import { t } from "../i18n";
const props = defineProps<{
  models: {
    key: string;
    name: string;
    providerKey?: string;
    providerName?: string;
    source: string;
  }[];
  compact?: boolean;
}>();
const failed = ref(new Set<string>());
const list = computed(() =>
  props.compact
    ? [...new Map(props.models.map((m) => [m.key, m])).values()]
    : props.models,
);
</script>
<template>
  <div v-if="list.length" class="flex flex-col gap-2">
    <div
      v-for="m in list"
      :key="m.key + m.source"
      class="flex items-center gap-2"
    >
      <img
        v-if="m.providerKey && !failed.has(m.providerKey)"
        :src="'/api/models/icon?provider=' + encodeURIComponent(m.providerKey)"
        alt=""
        class="size-5 shrink-0 object-contain"
        @error="failed.add(m.providerKey)"
      />
      <Bot v-else class="size-5 text-muted-foreground" />
      <div class="min-w-0">
        <p class="max-w-[220px] truncate" :title="m.name">{{ m.name }}</p>
        <p class="text-xs text-muted-foreground">
          {{ m.providerName || t("conversations.unknownProvider")
          }}<template v-if="!compact">
            · {{ t("conversations.modelSource." + m.source) }}</template
          >
        </p>
      </div>
    </div>
  </div>
  <span v-else>{{ t("conversations.unknown") }}</span>
</template>
