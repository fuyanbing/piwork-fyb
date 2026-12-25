<script setup lang="ts">
import { ArrowRight, Database } from "lucide-vue-next";
import { t } from "../../i18n";
</script>
<template>
  <header class="toolbar">
    <h1 class="heading">{{ t("adminSidebar.dataManagement") }}</h1>
    <span class="badge">{{ t("admin.comingSoon") }}</span>
  </header>
  <p class="muted mt-2">{{ t("admin.dataDescription") }}</p>
  <h2 class="mt-10 mb-3 text-[15px] font-semibold">
    {{ t("admin.dataTagline") }}
  </h2>
  <section class="panel">
    <div
      v-for="feature in ['knowledge', 'databases', 'enterpriseDocuments']"
      :key="feature"
      class="row min-h-[76px]"
    >
      <Database class="rounded-lg bg-muted p-2" :size="36" />
      <div class="flex-1">
        {{ t("admin." + feature) }}
        <p class="muted mt-1 text-xs">
          {{ t("admin.thisFeatureIsPlannedAndWillBe") }}
        </p>
      </div>
      <ArrowRight class="muted" :size="16" />
    </div>
  </section>
</template>
