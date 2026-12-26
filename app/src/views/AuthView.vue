<script setup lang="ts">
import AuthLayout from "../components/AuthLayout.vue";
import { computed, ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-vue-next";

import { useSessionStore } from "../stores/session";
import { t } from "../i18n";
import { request } from "../composables/actions";
const route = useRoute(),
  router = useRouter(),
  session = useSessionStore();
const register = computed(() => route.name === "register");
const emailField = ref<HTMLInputElement>();
onMounted(() => emailField.value?.focus());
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
  <AuthLayout :class="{ registration: register }"
    ><h1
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
          ><Mail
            v-if="!register"
            class="absolute left-4 top-4 size-[18px]" /><input
            ref="emailField"
            v-model.trim="email"
            name="email"
            autofocus
            type="email"
            autocomplete="email"
            class="field h-[50px] rounded-xl border-[#dbe1ec] bg-white pl-12 text-sm text-[#172033]"
            required
            :placeholder="
              register ? 'you@someo.ne' : 'you@company.com'
            " /></span
      ></label>
      <label class="grid gap-2 text-base text-[#8490aa]"
        >{{ t("auth.password")
        }}<span class="relative"
          ><LockKeyhole
            v-if="!register"
            class="absolute left-4 top-4 size-[18px]" /><input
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
            :aria-label="t(visible ? 'auth.hidePassword' : 'auth.showPassword')"
            @click="visible = !visible"
          >
            <component :is="visible ? Eye : EyeOff" :size="18" /></button></span
      ></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button
        type="submit"
        :disabled="busy"
        class="flex h-[50px] items-center justify-center gap-4 rounded-xl bg-[#202020] text-base font-semibold text-white hover:bg-[#333]"
      >
        {{
          t(busy ? "common.loading" : register ? "auth.signUp" : "auth.signIn")
        }}<ArrowRight v-if="!register" :size="18" />
      </button>
      <p v-if="register" class="text-center text-sm text-[#8490aa]">
        {{
          t(register ? "auth.confirmHaveAnAccount" : "auth.confirmNoAccount")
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
    </form></AuthLayout
  >
</template>

<style scoped>
.registration h1 {
  font-size: 32px;
  line-height: 40px;
}
.registration h1 + p {
  margin-top: 0;
  font-size: 14px;
  line-height: 20px;
  color: var(--muted-foreground);
}
.registration form {
  margin-top: 20px;
  gap: 16px;
}
.registration label {
  font-size: 14px;
  line-height: 14px;
}
.registration input {
  height: 36px;
  padding-left: 12px;
  border-radius: 6px;
}
.registration button[type="button"] {
  top: 0;
  width: 36px;
  height: 36px;
}
.registration button[type="submit"] {
  height: 36px;
  font-size: 14px;
  font-weight: 500;
  border-radius: 999px;
}
</style>
