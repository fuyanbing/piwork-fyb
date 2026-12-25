<script setup lang="ts">
import { useRoute } from "vue-router";
import Packages from "./Packages.vue";
import Mcp from "./Mcp.vue";
const route = useRoute();
</script>
<template>
  <section class="mx-auto max-w-[960px]">
    <Packages
      v-if="route.query.view === 'pi-plugins' || route.query.view === 'search'"
    /><Mcp v-else />
  </section>
</template>
