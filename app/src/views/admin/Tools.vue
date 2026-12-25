<script setup lang="ts">
import { useRoute } from "vue-router";
import Packages from "./Packages.vue";
import Mcp from "./Mcp.vue";
const route = useRoute();
</script>
<template>
  <Packages
    v-if="route.query.view === 'pi-plugins' || route.query.view === 'search'"
  /><Mcp v-else />
</template>
