<script setup lang="ts">
import { shallowRef, onMounted, onUnmounted, watch, ref } from "vue";
import { init, use, type ECharts, type EChartsCoreOption } from "echarts/core";
import { BarChart, PieChart } from "echarts/charts";
import {
  TooltipComponent,
  GridComponent,
  LegendComponent,
  GraphicComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

use([
  BarChart,
  PieChart,
  GraphicComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  CanvasRenderer,
]);
const props = defineProps<{ option: EChartsCoreOption }>();
const el = ref<HTMLElement>(),
  chart = shallowRef<ECharts>();
let observer: ResizeObserver;
function render() {
  chart.value?.setOption(props.option, true);
}
onMounted(() => {
  chart.value = init(el.value, undefined, { renderer: "canvas" });
  render();
  observer = new ResizeObserver(() => chart.value?.resize());
  observer.observe(el.value!);
});
watch(() => props.option, render, { flush: "post" });
onUnmounted(() => {
  observer?.disconnect();
  chart.value?.dispose();
});
</script>
<template><div ref="el" role="img" /></template>
