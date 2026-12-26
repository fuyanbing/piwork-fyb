<script setup lang="ts">
import { theme, locale, t } from "../i18n";
import { Check } from "lucide-vue-next";
const modes = ["light", "dark", "system"] as const;
</script>
<template>
  <section class="mt-8">
    <h2 class="mb-4 text-base font-medium leading-6">
      {{ t("settings.preferences") }}
    </h2>
    <div class="panel px-4">
      <label
        class="flex min-h-16 flex-col justify-between gap-4 border-b py-3 sm:flex-row sm:items-center"
      >
        <span
          ><span class="font-medium">{{
            t("settings.interfaceLanguage")
          }}</span>
          <span class="mt-1 block text-xs leading-5 text-muted-foreground">{{
            t("settings.chooseTheLanguageUsedAcrossThePlatform")
          }}</span></span
        >
        <select class="field h-11 sm:h-9 sm:w-[170px]!" v-model="locale">
          <option value="zh">中文</option>
          <option value="en">English</option>
        </select></label
      >
      <div
        class="flex min-h-16 flex-col justify-between gap-4 py-3 sm:flex-row sm:items-center"
      >
        <div>
          <h3 class="font-medium">{{ t("settings.appearance") }}</h3>
          <p class="mt-1 text-xs leading-5 text-muted-foreground">
            {{ t("settings.chooseLightDarkOrMatchYourSystem") }}
          </p>
        </div>
        <div
          class="grid w-full shrink-0 grid-cols-3 overflow-hidden rounded-[10px] border bg-background p-0.5 sm:w-[288px]"
          role="group"
          :aria-label="t('settings.appearance')"
        >
          <button
            v-for="id in modes"
            :key="id"
            class="flex h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-sm sm:h-8"
            :aria-pressed="theme === id"
            :class="
              theme === id
                ? 'bg-[var(--link-soft)] text-link'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="theme = id"
          >
            <Check v-if="theme === id" :size="14" />{{ t("settings." + id) }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
