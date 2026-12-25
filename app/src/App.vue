<script setup lang="ts">
import { ElConfigProvider } from "element-plus";
import zh from "element-plus/es/locale/lang/zh-cn";
import en from "element-plus/es/locale/lang/en";
import { locale } from "./i18n";
</script>
<template>
  <ElConfigProvider :locale="locale === 'zh' ? zh : en"
    ><RouterView
  /></ElConfigProvider>
</template>
