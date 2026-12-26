<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { ElMessage } from "element-plus";
import { useResource, request } from "../composables/actions";
import { useSessionStore } from "../stores/session";
import { t } from "../i18n";
import AdminShell from "../components/AdminShell.vue";
import Usage from "../components/Usage.vue";
import {
  UserRound,
  Mail,
  ShieldCheck,
  Building2,
  CalendarDays,
  Pencil,
} from "lucide-vue-next";
const editing = ref(false);
import State from "../components/State.vue";
type Profile = {
  account: {
    name: string | null;
    email: string;
    createdAt: string;
    department?: string;
    image: string | null;
    role: string;
    roles: string[];
  };
  stats: {
    total: number;
    succeeded: number;
    totalTokens: number;
    longestSeconds: number;
    lastActive: string;
  };
  activity: { date: string; count: number; tokens: number | null }[];
};
const route = useRoute(),
  session = useSessionStore();
const { data, loading, error, load } = useResource<{ profile?: Profile }>(
  () => "/api/profile",
  {},
);
const account = computed(() => data.value.profile?.account);
const section = computed(() => String(route.params.section));
const password = ref(""),
  next = ref(""),
  confirmation = ref(""),
  name = ref(""),
  busy = ref(false),
  input = ref<HTMLInputElement>();
watch(
  [account, section],
  () => {
    name.value =
      account.value?.name || account.value?.email.split("@")[0] || "";
    editing.value = false;
    password.value = next.value = confirmation.value = "";
  },
  { immediate: true },
);
async function save(body: unknown) {
  busy.value = true;
  try {
    await request(
      body instanceof FormData ? "/api/profile/avatar" : "/api/profile",
      body instanceof FormData ? "POST" : "PATCH",
      body,
    );
    await Promise.all([load(), session.loadProfile()]);
    ElMessage.success(t("profile.saved"));
  } catch (e) {
    ElMessage.error(
      t(
        e instanceof Error && e.message === "wrongPassword"
          ? "profile.wrongPassword"
          : "profile.failed",
      ),
    );
  } finally {
    busy.value = false;
  }
}
function avatar(remove = false) {
  const file = input.value?.files?.[0];
  const form = new FormData();
  if (remove) form.append("remove", "true");
  else if (
    file &&
    file.size <= 2097152 &&
    ["image/jpeg", "image/webp", "image/png"].includes(file.type)
  )
    form.append("file", file);
  else {
    ElMessage.error(t("profile.invalidAvatar"));
    return;
  }
  if (input.value) input.value.value = "";
  return save(form);
}
function change() {
  if (next.value !== confirmation.value) {
    ElMessage.error(t("profile.mismatch"));
    return;
  }
  if (new TextEncoder().encode(next.value).length > 72) {
    ElMessage.error(t("profile.invalidPassword"));
    return;
  }
  return save({ currentPassword: password.value, newPassword: next.value });
}
</script>
<template>
  <AdminShell
    ><section class="mx-auto max-w-[960px]">
      <h1 class="text-2xl font-semibold">
        {{
          t(
            section === "profile"
              ? "profile.title"
              : section === "usage"
                ? "profile.usage"
                : "profile.password",
          )
        }}
      </h1>
      <State :loading="loading" :error="error" @retry="load">
        <template v-if="data.profile && account">
          <template v-if="section === 'profile'">
            <div class="flex flex-col items-center gap-2 py-10">
              <img
                v-if="account.image"
                :src="account.image"
                class="size-20 rounded-full object-cover"
                alt=""
              />
              <span
                v-else
                class="grid size-20 place-items-center rounded-full bg-primary/10 text-3xl text-primary"
                >{{ name[0]?.toUpperCase() }}</span
              >
              <input
                ref="input"
                type="file"
                hidden
                accept="image/png,image/jpeg,image/webp"
                @change="avatar()"
              />
              <div class="toolbar">
                <button
                  class="btn rounded-full!"
                  :disabled="busy"
                  @click="input?.click()"
                >
                  {{ t("profile.uploadAvatar") }}
                </button>
                <button class="btn" v-if="account.image" @click="avatar(true)">
                  {{ t("profile.resetAvatar") }}
                </button>
              </div>
              <strong class="text-xl font-semibold break-words">{{
                account.name || account.email.split("@")[0]
              }}</strong><span class="muted">{{ account.email }}</span>
            </div>
            <section class="rounded-xl border p-6">
              <h2 class="toolbar font-semibold mb-3 text-base">
                {{ t("profile.account") }}
                <button
                  class="btn rounded-full! ml-auto"
                  @click="
                    editing = !editing;
                    name = account.name || account.email.split('@')[0];
                  "
                >
                  <Pencil class="size-3!" />{{
                    t(editing ? "common.cancel" : "profile.edit")
                  }}
                </button>
              </h2>
              <form
                class="row gap-4 px-0! py-5!"
                @submit.prevent="save({ name })"
              >
                <UserRound :size="20" /><span
                  class="w-20 shrink-0 text-muted-foreground"
                  >{{ t("profile.name") }}</span
                >
                <template v-if="editing"
                  ><input
                    class="field flex-1"
                    maxlength="64"
                    required
                    v-model.trim="name"
                    :aria-label="t('profile.name')"
                  /><button class="btn solid" :disabled="busy || !name">
                    {{ t("profile.save") }}
                  </button></template
                >
                <template v-else>{{ name }}</template>
              </form>
              <div
                class="row gap-4 px-0! py-5!"
                v-for="([icon, key, value], i) in [
                  [Mail, 'email', account.email],
                  [
                    ShieldCheck,
                    'role',
                    account.roles.join(', ') ||
                      t('profile.roles.' + account.role),
                  ],
                  [
                    Building2,
                    'department',
                    account.department || t('profile.unassigned'),
                  ],
                  [CalendarDays, 'joined', account.createdAt],
                ] as const"
                :key="i"
              >
                <component :is="icon" :size="20" /><span
                  class="w-20 shrink-0 text-muted-foreground"
                  >{{ t("profile." + key) }}</span
                >{{ value }}
              </div>
            </section>
          </template>
          <form
            v-else-if="section === 'security'"
            class="mt-8 grid gap-5 rounded-xl border p-6"
            @submit.prevent="change"
          >
            <p class="muted">{{ t("profile.passwordHint") }}</p>
            <label class="label"
              >{{ t("profile.currentPassword")
              }}<input
                type="password"
                autocomplete="current-password"
                class="field bg-background!"
                v-model="password"
                required
            /></label>
            <label class="label"
              >{{ t("profile.newPassword")
              }}<input
                type="password"
                autocomplete="new-password"
                class="field bg-background!"
                v-model="next"
                required
                minlength="8"
            /></label>
            <label class="label"
              >{{ t("profile.confirmPassword")
              }}<input
                type="password"
                autocomplete="new-password"
                class="field bg-background!"
                v-model="confirmation"
                required
                minlength="8"
            /></label>
            <button class="btn solid justify-self-start" :disabled="busy">
              {{ t("profile.save") }}
            </button>
          </form>
          <Usage
            v-else
            :stats="data.profile.stats"
            :activity="data.profile.activity" /></template
      ></State></section
  ></AdminShell>
</template>
