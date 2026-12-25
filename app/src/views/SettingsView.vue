<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { ElMessage } from "element-plus";
import { useResource, request } from "../composables/actions";
import { useSessionStore } from "../stores/session";
import { t } from "../i18n";
import AdminShell from "../components/AdminShell.vue";
import Preferences from "../components/Preferences.vue";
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
    ><section class="mx-auto max-w-[820px]">
      <h1 class="heading mb-6">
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
            <section class="panel">
              <h2 class="panel-title">{{ t("profile.account") }}</h2>
              <div class="row">
                <img
                  v-if="account.image"
                  :src="account.image"
                  class="size-16 rounded-full object-cover"
                  alt=""
                /><span
                  v-else
                  class="grid size-16 place-items-center rounded-full bg-muted text-xl"
                  >{{ name[0]?.toUpperCase() }}</span
                >
                <input
                  ref="input"
                  type="file"
                  hidden
                  accept="image/png,image/jpeg,image/webp"
                  @change="avatar()"
                />
                <button class="btn" :disabled="busy" @click="input?.click()">
                  {{ t("profile.uploadAvatar") }}</button><button
                  v-if="account.image"
                  class="btn"
                  @click="avatar(true)"
                >
                  {{ t("profile.resetAvatar") }}
                </button>
              </div>
              <form class="row" @submit.prevent="save({ name })">
                <label class="w-28" for="name">{{ t("profile.name") }}</label
                ><input
                  id="name"
                  class="field flex-1"
                  maxlength="64"
                  required
                  v-model.trim="name"
                /><button class="btn solid" :disabled="busy || !name">
                  {{ t("profile.save") }}
                </button>
              </form>
              <div
                class="row"
                v-for="(value, key) in {
                  email: account.email,
                  role:
                    account.roles.join(', ') ||
                    t('profile.roles.' + account.role),
                  department: account.department || t('profile.unassigned'),
                  joined: account.createdAt,
                }"
                :key="key"
              >
                <span class="w-28">{{ t("profile." + key) }}</span
                >{{ value }}
              </div>
            </section>
            <Preferences
          /></template>
          <form
            v-else-if="section === 'security'"
            class="panel grid gap-5 p-6"
            @submit.prevent="change"
          >
            <p class="muted">{{ t("profile.passwordHint") }}</p>
            <label class="label"
              >{{ t("profile.currentPassword")
              }}<input
                type="password"
                autocomplete="current-password"
                class="field"
                v-model="password"
                required
            /></label>
            <label class="label"
              >{{ t("profile.newPassword")
              }}<input
                type="password"
                autocomplete="new-password"
                class="field"
                v-model="next"
                required
                minlength="8"
            /></label>
            <label class="label"
              >{{ t("profile.confirmPassword")
              }}<input
                type="password"
                autocomplete="new-password"
                class="field"
                v-model="confirmation"
                required
                minlength="8"
            /></label>
            <button class="btn solid justify-self-end" :disabled="busy">
              {{ t("common.saveChanges") }}
            </button>
          </form>
          <template v-else>
            <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
              <article
                v-for="(val, label) in {
                  [t('profile.total')]: data.profile.stats.total,
                  [t('profile.succeeded')]: data.profile.stats.succeeded,
                  [t('usage.totalTokens')]: data.profile.stats.totalTokens,
                  [t('profile.longest')]:
                    Math.round(data.profile.stats.longestSeconds / 60) +
                    ' ' +
                    t('profile.minutes'),
                }"
                class="panel p-4"
                :key="label"
              >
                <p class="muted">{{ label }}</p>
                <strong class="mt-3 block text-xl">{{
                  val.toLocaleString()
                }}</strong>
              </article>
            </div>
            <div class="panel mt-6">
              <h2 class="panel-title">{{ t("usage.activity") }}</h2>
              <div class="overflow-auto p-5">
                <div
                  class="grid min-w-[620px] grid-flow-col grid-rows-7 gap-[3px]"
                >
                  <span
                    v-for="item in data.profile.activity"
                    :key="item.date"
                    :title="item.date + ' · ' + (item.tokens ?? '—')"
                    class="aspect-square rounded-[2px]"
                    :style="{
                      background: item.tokens
                        ? 'rgba(22,127,85,' +
                          Math.min(1, 0.25 + Math.log10(1 + item.tokens) / 8) +
                          ')'
                        : 'var(--muted)',
                    }"
                  />
                </div>
              </div>
              <p class="muted p-4">
                {{ t("profile.lastActive") }} ·
                {{ data.profile.stats.lastActive || t("profile.never") }}
              </p>
            </div>
          </template></template
        ></State
      >
    </section></AdminShell
  >
</template>
