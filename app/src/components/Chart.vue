<script setup lang="ts">
import { shallowRef, onMounted, onUnmounted, watch, ref } from "vue";
import { init, use, type ECharts, type EChartsCoreOption } from "echarts/core";
import { BarChart, PieChart, LineChart } from "echarts/charts";
import {
  TooltipComponent,
  GridComponent,
  LegendComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { theme } from "../i18n";
use([
  BarChart,
  PieChart,
  LineChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  SVGRenderer,
]);
const props = defineProps<{ option: EChartsCoreOption }>();
const el = ref<HTMLElement>(),
  chart = shallowRef<ECharts>();
let observer: ResizeObserver;
function render() {
  chart.value?.setOption(
    {
      color: ["#007aff", "#00ccbe", "#9bc8ff", "#ffc44c"],
      textStyle: {
        color: getComputedStyle(el.value!).color,
        fontFamily: "inherit",
      },
      tooltip: { renderMode: "richText" },
      ...props.option,
    },
    true,
  );
}
onMounted(() => {
  chart.value = init(el.value, undefined, { renderer: "svg" });
  render();
  observer = new ResizeObserver(() => chart.value?.resize());
  observer.observe(el.value!);
});
watch([() => props.option, theme], render, { flush: "post" });
onUnmounted(() => {
  observer?.disconnect();
  chart.value?.dispose();
});
</script>
<template><div ref="el" class="min-h-52 w-full min-w-0" /></template>
