<script setup lang="ts">
import { ref, watch } from "vue";
import { ElDrawer } from "element-plus";
import { RefreshCw, Container, Search } from "lucide-vue-next";
import { useResource, request, confirmAction } from "../../composables/actions";
import { date, t } from "../../i18n";
import State from "../../components/State.vue";
import Pager from "../../components/Pager.vue";
type Instance = {
  id: string;
  externalId: string;
  provider: string;
  chatId: string;
  userName: string;
  userEmail: string;
  userId: string;
  image: string;
  status: string;
  expiresAt: string;
  lastRenewedAt: string;
  runtimeConfig?: {
    resource?: { cpuCores?: number; memoryMB?: number };
    workspace?: string;
  };
};
const path = "/api/admin/sandboxes";
const page = ref(1),
  filter = ref("all"),
  query = ref(""),
  detail = ref<Instance>(),
  busy = ref(false);
const { data, loading, error, load } = useResource<{
  instances: Instance[];
  total: number;
}>(
  () =>
    path +
    "?page=" +
    page.value +
    "&status=" +
    filter.value +
    "&query=" +
    encodeURIComponent(query.value),
  { instances: [], total: 0 },
);
watch([filter, query], () => (page.value = 1));
async function action(s: Instance, action: string) {
  if (
    action === "destroy" &&
    !(await confirmAction(
      t("sandboxes.destroyTitle"),
      t("sandboxes.destroyDescription", { externalId: s.externalId }),
    ))
  )
    return;
  busy.value = true;
  try {
    await request(path, "POST", {
      provider: s.provider,
      externalId: s.externalId,
      action,
    });
    await load();
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <header class="toolbar">
    <h1 class="heading mr-auto">{{ t("sandboxes.title") }}</h1>
    <button class="btn" @click="load">
      <RefreshCw />{{ t("sandboxes.refresh") }}
    </button>
  </header>
  <p class="muted mt-2">{{ t("admin.sandboxManagementDescription") }}</p>
  <div class="toolbar my-5">
    <label class="relative min-w-48 flex-1">
      <Search
        :size="16"
        class="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
      <input
        class="field pl-9!"
        v-model.trim="query"
        :placeholder="t('sandboxes.searchPlaceholder')"
    /></label>
    <div class="toolbar">
      <button
        class="btn border-0!"
        :class="filter === i && 'bg-muted!'"
        @click="filter = i"
        v-for="i in ['all', 'active', 'error', 'destroyed']"
        :key="i"
        :value="i"
      >
        {{ t("sandboxes.filter" + i[0].toUpperCase() + i.slice(1)) }}
      </button>
    </div>
  </div>
  <State :loading="loading" :error="error" @retry="load">
    <div class="panel overflow-auto!">
      <h2 class="px-6 pt-5 text-sm font-medium">
        {{ t("sandboxes.currentCount", { count: data.total }) }}
      </h2>
      <table v-if="data.instances.length" class="data">
        <thead>
          <tr>
            <th
              v-for="key in [
                'colSandbox',
                'colUser',
                'colProvider',
                'colStatus',
                'colExpires',
                'colActions',
              ]"
              :key="key"
            >
              {{ t("sandboxes." + key) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in data.instances" :key="s.id">
            <td>{{ s.externalId }}</td>
            <td>{{ s.userName || s.userEmail || s.userId }}</td>
            <td>{{ s.provider }}</td>
            <td>{{ s.status }}</td>
            <td>{{ date(s.expiresAt) }}</td>
            <td>
              <div class="toolbar">
                <button class="btn" @click="detail = s">
                  {{ t("sandboxes.view") }}
                </button>
                <template v-if="!['destroyed', 'expired'].includes(s.status)"
                  ><button
                    class="btn"
                    :disabled="busy"
                    @click="action(s, 'renew')"
                  >
                    {{ t("sandboxes.extendHour") }}</button
                  ><button
                    class="btn danger"
                    :disabled="busy"
                    @click="action(s, 'destroy')"
                  >
                    {{ t("sandboxes.destroyAction") }}
                  </button></template
                >
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <p class="muted py-16 text-center" v-if="!data.instances.length">
        <Container class="mx-auto mb-3" :size="28" />
        {{ t("sandboxes.emptyTitle")
        }}<small class="block mt-2">{{
          t("sandboxes.emptyDescription")
        }}</small>
      </p>
      <Pager
        v-if="data.total"
        v-model="page"
        :total="data.total"
        :size="10"
      /></div
  ></State>
  <ElDrawer
    size="min(520px,100%)"
    :model-value="!!detail"
    :title="t('sandboxes.detailsTitle')"
    @close="detail = undefined"
    ><template v-if="detail"
      ><p class="muted mb-6">{{ t("sandboxes.detailsDescription") }}</p>
      <div
        class="row"
        v-for="(value, key) in {
          colSandbox: detail.externalId,
          chatId: detail.chatId,
          image: detail.image,
          provider: detail.provider,
          cpu: detail.runtimeConfig?.resource?.cpuCores,
          memory: detail.runtimeConfig?.resource?.memoryMB,
          colLastRenewed: date(detail.lastRenewedAt),
        }"
        :key="key"
      >
        <strong>{{ t("sandboxes." + key) }}</strong>{{ value || "—" }}
      </div>
      <RouterLink
        v-if="detail.chatId"
        class="btn mt-4"
        :to="{ path: '/admin/conversations', query: { id: detail.chatId } }"
        >{{ t("sandboxes.viewTask") }}</RouterLink
      ></template
    ></ElDrawer
  >
</template>
