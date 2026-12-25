<script setup lang="ts">
import { theme, locale, t } from "../i18n";
</script>
<template>
  <section class="panel mt-6">
    <h2 class="panel-title">{{ t("settings.preferences") }}</h2>
    <label class="row py-5!"
      ><span class="flex-1"
        ><strong>{{ t("settings.appearance") }}</strong
        ><span class="muted mt-1 block">{{
          t("settings.chooseLightDarkOrMatchYourSystem")
        }}</span></span
      ><select class="field w-36!" v-model="theme">
        <option v-for="id in ['system', 'light', 'dark']" :value="id" :key="id">
          {{ t("settings." + id) }}
        </option>
      </select></label
    >
    <label class="row py-5!"
      ><span class="flex-1"
        ><strong>{{ t("settings.interfaceLanguage") }}</strong
        ><span class="muted mt-1 block">{{
          t("settings.chooseTheLanguageUsedAcrossThePlatform")
        }}</span></span
      ><select class="field w-36!" v-model="locale">
        <option value="zh">中文</option>
        <option value="en">English</option>
      </select></label
    >
  </section>
</template>
