<script setup lang="ts">
import { t } from "../i18n";
defineProps<{ loading: boolean; error: string }>();
defineEmits<{ retry: [] }>();
</script>
<template>
  <div v-if="loading" class="muted p-8 text-center" role="status">
    {{ t("common.loading") }}
  </div>
  <div v-else-if="error" class="error p-6 text-center" role="alert">
    {{ error }}
    <button class="btn ml-3" @click="$emit('retry')">
      {{ t("common.retry") }}
    </button>
  </div>
  <slot v-else />
</template>
