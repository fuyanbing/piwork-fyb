<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-vue-next";
import RuntimeIllustration from "../components/RuntimeIllustration.vue";
import { useSessionStore } from "../stores/session";
import { t } from "../i18n";
import { request } from "../composables/actions";
const route = useRoute(),
  router = useRouter(),
  session = useSessionStore();
const register = computed(() => route.name === "register");
const email = ref(""),
  password = ref(""),
  error = ref(""),
  visible = ref(false),
  busy = ref(false);
async function submit() {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    if (register.value) {
      await request("/api/auth/register", "POST", {
        email: email.value,
        password: password.value,
      });
      await session.load(true);
      if (!session.isAuthenticated)
        await session.signIn(email.value, password.value);
    } else await session.signIn(email.value, password.value);
    const target = route.query.callbackUrl;
    await router.replace(
      typeof target === "string" && /^\/(?![\/\\])/.test(target) ? target : "/",
    );
  } catch (e) {
    error.value = t(
      !register.value
        ? "auth.invalidCredentials"
        : e instanceof Error && e.message === "user_exists"
          ? "auth.accountAlreadyExists"
          : "auth.failedToCreateAccount",
    );
  } finally {
    busy.value = false;
  }
}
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
        <h1
          class="text-[34px] font-semibold leading-tight tracking-tight sm:text-[38px]"
        >
          {{ t(register ? "auth.createAccount" : "auth.welcomeLogin") }}
        </h1>
        <p class="mt-3 text-lg leading-relaxed text-[#8490aa]">
          {{ t(register ? "auth.getStartedForFree" : "auth.loginDescription") }}
        </p>
        <form class="mt-11 flex flex-col gap-6" @submit.prevent="submit">
          <label class="grid gap-2 text-base text-[#8490aa]"
            >{{ t("common.email")
            }}<span class="relative"
              ><Mail class="absolute left-4 top-4 size-[18px]" /><input
                v-model.trim="email"
                name="email"
                autofocus
                type="email"
                autocomplete="email"
                class="field h-[50px] rounded-xl border-[#dbe1ec] bg-white pl-12 text-sm text-[#172033]"
                required
                placeholder="you@company.com" /></span
          ></label>
          <label class="grid gap-2 text-base text-[#8490aa]"
            >{{ t("auth.password")
            }}<span class="relative"
              ><LockKeyhole class="absolute left-4 top-4 size-[18px]" /><input
                v-model="password"
                name="password"
                :autocomplete="register ? 'new-password' : 'current-password'"
                :type="visible ? 'text' : 'password'"
                placeholder="••••••••"
                class="field h-[50px] rounded-xl border-[#dbe1ec] bg-white px-12 text-sm text-[#172033]"
                required
                :minlength="register ? 6 : 1" />
              <button
                type="button"
                class="absolute right-1 top-1 grid size-11 place-items-center"
                :aria-label="
                  t(visible ? 'auth.hidePassword' : 'auth.showPassword')
                "
                @click="visible = !visible"
              >
                <component
                  :is="visible ? Eye : EyeOff"
                  :size="18"
                /></button></span
          ></label>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button
            type="submit"
            :disabled="busy"
            class="flex h-[50px] items-center justify-center gap-4 rounded-xl bg-[#202020] text-base font-semibold text-white hover:bg-[#333]"
          >
            {{
              t(
                busy
                  ? "common.loading"
                  : register
                    ? "auth.signUp"
                    : "auth.signIn",
              )
            }}<ArrowRight :size="18" />
          </button>
          <p class="text-center text-sm text-[#8490aa]">
            {{
              t(
                register
                  ? "auth.confirmHaveAnAccount"
                  : "auth.confirmNoAccount",
              )
            }}
            <RouterLink
              class="text-black hover:underline"
              :to="{
                name: register ? 'login' : 'register',
                query: route.query,
              }"
              @click="
                error = '';
                password = '';
              "
              >{{ t(register ? "auth.signIn" : "auth.signUp") }}</RouterLink
            >
          </p>
        </form>
      </div>
    </section>
    <RuntimeIllustration />
  </main>
</template>
