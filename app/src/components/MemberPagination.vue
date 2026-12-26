<script setup lang="ts">
import { computed } from "vue";
import { t } from "../i18n";
const page = defineModel<number>({ required: true });
const size = defineModel<number>("size", { required: true });
const props = defineProps<{ total: number }>();
const pages = computed(() => Math.max(1, Math.ceil(props.total / size.value)));
</script>
<template>
  <nav
    :aria-label="t('memberPagination.label')"
    class="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm"
  >
    <span aria-live="polite" class="text-muted-foreground">{{
      t("memberPagination.total", { count: total })
    }}</span>
    <div class="toolbar">
      <select
        v-model.number="size"
        class="h-8 rounded-md border bg-card px-2"
        :aria-label="t('memberPagination.pageSize')"
      >
        <option v-for="n in [10, 20, 50]" :key="n" :value="n">
          {{ t("memberPagination.perPage", { count: n }) }}
        </option>
      </select>
      <button
        class="btn min-h-8! text-xs"
        :disabled="page <= 1"
        @click="page--"
      >
        {{ t("memberPagination.previous") }}
      </button>
      <span class="text-muted-foreground" aria-live="polite">{{
        t("memberPagination.page", { page, pages })
      }}</span>
      <button
        class="btn min-h-8! text-xs"
        :disabled="page >= pages"
        @click="page++"
      >
        {{ t("memberPagination.next") }}
      </button>
    </div>
  </nav>
</template>
