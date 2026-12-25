<script setup lang="ts">
import RuntimeIllustration from "./RuntimeIllustration.vue";
</script>
<template>
  <main class="flex min-h-dvh w-full bg-white text-[#111827] lg:min-h-[760px]">
    <section
      class="flex min-h-dvh w-full flex-col px-7 py-8 sm:px-14 lg:w-[38%] lg:max-w-[580px] lg:shrink-0 lg:px-[clamp(40px,5vw,80px)] lg:py-10"
    >
      <div
        class="mx-auto flex w-full max-w-[384px] flex-1 flex-col justify-center py-12 lg:-translate-y-16 lg:py-16"
      >
        <div class="mb-14 flex items-center gap-4 sm:mb-16">
          <img src="/piwork-logo.svg" class="size-12" alt="" /><span
            class="text-[42px] font-semibold leading-none tracking-[-0.055em] text-[#070f26]"
            >piwork</span
          >
        </div>
        <slot />
      </div>
    </section>
    <RuntimeIllustration />
  </main>
</template>
