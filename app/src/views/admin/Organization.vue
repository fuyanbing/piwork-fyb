<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  UserCheck,
  X,
  Search,
  Check,
  UserMinus,
  Plus,
  Building2,
  UsersRound,
  Pencil,
  Trash2,
} from "lucide-vue-next";
import { ElDialog, ElSwitch } from "element-plus";
import { useSessionStore } from "../../stores/session";
import { request, confirmAction, useResource } from "../../composables/actions";
import State from "../../components/State.vue";
import Pager from "../../components/Pager.vue";
import RolePolicy from "../../components/RolePolicy.vue";
import { t } from "../../i18n";
type Department = {
  id: string;
  name: string;
  parentId: string | null;
  leaderId: string | null;
};
type Member = {
  id: string;
  userId: string;
  name: string;
  title: string;
  email: string;
  departmentId: string | null;
  role: string;
  status: string;
  departmentName?: string;
};
type Role = {
  id: string;
  name: string;
  memberIds: string[];
  memberLimit?: number;
  description: string;
  type: string;
};
const session = useSessionStore(),
  route = useRoute();
const view = computed(() =>
  route.query.view === "members"
    ? "members"
    : route.query.view === "permissions"
      ? "roles"
      : "organization",
);
const api = computed(() => "/api/admin/" + view.value);
const { data, error, loading, load } = useResource<{
  departments: Department[];
  members: Member[];
  roles: Role[];
}>(() => api.value, { departments: [], members: [], roles: [] });
const search = ref(""),
  selected = ref(""),
  roleId = ref(""),
  page = ref(1),
  roleTab = ref("members"),
  busy = ref(false);
const editing = ref(false),
  role = ref<Role>(),
  memberQuery = ref(""),
  selecting = ref(false),
  draftMembers = ref<string[]>([]);
const visibleMembers = computed(() =>
  data.value.members.filter((m) =>
    matches(memberQuery.value.trim(), m.name, m.email, m.departmentName),
  ),
);
const assignedMembers = computed(
  () =>
    role.value?.memberIds
      .map((id) => data.value.members.find((m) => m.id === id))
      .filter((m): m is Member => !!m) ?? [],
);
function pickMembers() {
  memberQuery.value = "";
  draftMembers.value = [...(role.value?.memberIds ?? [])];
  selecting.value = true;
}
function toggleMember(id: string) {
  if (role.value?.memberLimit === 1) draftMembers.value = [id];
  else if (draftMembers.value.includes(id))
    draftMembers.value = draftMembers.value.filter((m) => m !== id);
  else draftMembers.value.push(id);
}
async function saveMembers(memberIds: string[]) {
  const current = role.value;
  if (!current || busy.value) return;
  busy.value = true;
  try {
    const updated = await request<Role>(
      "/api/admin/roles/" + current.id + "/members",
      "PUT",
      { memberIds },
    );
    const index = data.value.roles?.findIndex((r) => r.id === current.id);
    if (view.value === "roles" && index >= 0) data.value.roles[index] = updated;
    if (role.value?.id === current.id) {
      role.value = updated;
      selecting.value = false;
    }
  } finally {
    busy.value = false;
  }
}

const blank = () => ({
  id: "",
  name: "",
  title: "",
  email: "",
  password: "",
  departmentId: null as string | null,
  role: "member",
  status: "enabled",
  parentId: null as string | null,
  leaderId: null as string | null,
  description: "",
});
const form = ref(blank());
const nameInput = ref<HTMLInputElement>();
const title = computed(() =>
  t(
    {
      roles: "admin.rolesPermissions",
      members: "members.members",
      organization: "organization.organization",
    }[view.value],
  ),
);
const action = computed(() =>
  t(
    {
      roles: form.value.id ? "admin.editRole" : "admin.createRole",
      members: form.value.id ? "members.editMember" : "members.addMember",
      organization: form.value.id
        ? "organization.editDepartment"
        : "organization.newDepartment",
    }[view.value],
  ),
);
const dialogInfo = computed(
  () =>
    ({
      members: {
        width: 520,
        description: form.value.id
          ? "members.updateMemberDetailsDepartmentAndRoleChanges"
          : "members.addATeamMemberWhoCanSign",
        submit: "members.addMember",
      },
      roles: {
        width: 480,
        description: form.value.id
          ? "admin.updateTheNameAndDescriptionOfThis"
          : "admin.afterCreatingACustomRoleAddMembers",
        submit: "admin.createRole",
      },
      organization: {
        width: 460,
        description: form.value.id
          ? "organization.updateDepartmentDetailsChangesSyncToThe"
          : "organization.createADepartmentUnderTheSelectedParent",
        submit: "organization.createDepartment",
      },
    })[view.value],
);
const matches = (q: string, ...s: unknown[]) =>
  s.join(" ").toLowerCase().includes(q.toLowerCase());
const members = computed(() =>
  data.value.members.filter((m) =>
    matches(search.value, m.name, m.email, m.departmentName, m.title),
  ),
);
const roles = computed(() =>
  data.value.roles?.filter((r) => matches(search.value, r.name, r.description)),
);
const activeRole = computed(
  () => roles.value?.find((r) => r.id === roleId.value) ?? roles.value?.[0],
);
const participants = computed(() =>
  data.value.members.filter((m) => activeRole.value?.memberIds.includes(m.id)),
);
const counts = computed(() => [
  [t("members.totalMembers"), data.value.members.length],
  [
    t("common.enabled"),
    data.value.members.filter((m) => m.status === "enabled").length,
  ],
  [
    t("skills.disabled"),
    data.value.members.filter((m) => m.status === "disabled").length,
  ],
]);
watch([search, roleId, view, roleTab], () => (page.value = 1));
watch(
  () =>
    view.value === "roles" ? participants.value.length : members.value.length,
  (n) => (page.value = Math.min(page.value, Math.max(1, Math.ceil(n / 10)))),
);
const departments = computed(() => {
  const list: (Department & { depth: number })[] = [];
  const visit = (id: string | null, depth: number) => {
    for (const d of data.value.departments || [])
      if (d.parentId === id && !list.some((v) => v.id === d.id)) {
        list.push({ ...d, depth });
        visit(d.id, depth + 1);
      }
  };
  visit(null, 0);
  return list;
});
const department = computed(
  () =>
    departments.value.find((d) => d.id === selected.value) ||
    departments.value[0],
);
function show(row?: Department | Member | Role) {
  form.value = {
    ...blank(),
    ...row,
    parentId:
      row && "parentId" in row ? row.parentId : department.value?.id || null,
    name: row?.name || "",
  };
  editing.value = true;
}
async function mutate(method: string, body: unknown, suffix = "") {
  if (busy.value) return;
  busy.value = true;
  try {
    await request(api.value + suffix, method, body);
    editing.value = false;
    role.value = undefined;
    await load();
  } finally {
    busy.value = false;
  }
}
function save() {
  const {
    id,
    name,
    parentId,
    leaderId,
    email,
    password,
    departmentId,
    role,
    status,
    title,
    description,
  } = form.value;
  const input =
    view.value === "members"
      ? {
          name,
          departmentId,
          role,
          title,
          ...(id ? { id, status } : { email, password }),
        }
      : view.value === "roles"
        ? { id, name, description }
        : { id, name, parentId, leaderId };
  return mutate(id ? "PATCH" : "POST", input);
}
async function remove(row: Department | Member | Role) {
  const name = row.name || ("email" in row ? row.email : "");
  const message =
    "email" in row
      ? t("members.thisPermanentlyDeletesIncludingTheirAccountMember", {
          name,
          email: row.email,
        })
      : "memberIds" in row
        ? t("admin.deleteRoleDescription", { name })
        : t("organization.thisPermanentlyDeletesItsDirectMembersWill", {
            name,
            count: data.value.members.filter((m) => m.departmentId === row.id)
              .length,
          });
  if (await confirmAction(t("common.delete") + " " + name, message))
    await mutate("DELETE", { id: row.id });
}
watch(view, () => {
  search.value = "";
  editing.value = false;
  roleId.value = "";
  roleTab.value = "members";
  role.value = undefined;
  selected.value = "";
});
</script>
<template>
  <header class="toolbar items-start!">
    <h1 class="heading flex-1">{{ title }}</h1>
    <input
      v-if="view !== 'roles'"
      class="field max-w-64"
      v-model="search"
      type="search"
      :placeholder="
        t(
          view === 'members'
            ? 'common.searchNameEmailOrDepartment'
            : 'organization.searchDepartments',
        )
      "
    />
    <button class="btn solid" @click="show()">
      <Plus />{{
        t(
          view === "members"
            ? "members.addMember"
            : view === "roles"
              ? "admin.createRole"
              : "organization.newDepartment",
        )
      }}
    </button>
  </header>
  <p class="muted mt-2 mb-6">
    {{
      t(
        view === "members"
          ? "members.addAndManageTeamMembersAndControl"
          : view === "roles"
            ? "roleWorkspace.description"
            : "organization.manageTheCompanySDepartmentHierarchyAnd",
      )
    }}
  </p>
  <State :loading="loading" :error="error" @retry="load">
    <div
      v-if="view === 'organization'"
      class="grid gap-4 md:grid-cols-[minmax(260px,1fr)_minmax(0,2fr)]"
    >
      <section class="panel">
        <h2 class="panel-title">{{ t("organization.organizationTree") }}</h2>
        <div class="p-3">
          <button
            class="item"
            :class="{ active: department?.id === d.id }"
            v-for="d in departments.filter((d) => matches(search, d.name))"
            :key="d.id"
            :style="{ paddingLeft: 12 + d.depth * 16 + 'px' }"
            @click="selected = d.id"
          >
            <Building2 />{{ d.name }}
          </button>
          <p class="muted p-4" v-if="!departments.length">
            {{ t("organization.noDepartmentsYetSelectNewDepartmentTo") }}
          </p>
        </div>
      </section>
      <section class="panel">
        <template v-if="department"
          ><header class="panel-title">
            <span class="flex-1">{{ department.name }}</span><button
              class="icon"
              @click="show(department)"
            >
              <Pencil /></button
            ><button class="icon" @click="remove(department)">
              <Trash2 />
            </button>
          </header>
          <div class="row">
            {{ t("organization.manager") }} ·
            {{
              data.members.find((m) => m.id === department?.leaderId)?.name ||
              t("organization.notSet")
            }}
          </div>
          <h3 class="px-4 py-5 font-medium">
            {{ t("organization.departmentMembers") }}
          </h3>
          <div
            v-for="m in data.members.filter(
              (m) => m.departmentId === department?.id,
            )"
            :key="m.id"
            class="row"
          >
            <UsersRound :size="16" />{{ m.name || m.email
            }}<span class="muted">{{ m.title }}</span>
          </div></template
        >
        <p v-else class="muted p-12 text-center">
          {{ t("organization.createTheFirstDepartmentToViewIts") }}
        </p>
      </section>
    </div>
    <template v-else-if="view === 'members'">
      <div class="grid sm:grid-cols-3 gap-4 mb-6">
        <div
          v-for="([label, count], i) in counts"
          :key="label"
          class="panel relative p-5"
        >
          <p class="muted">{{ label }}</p>
          <strong class="text-2xl">{{ count }}</strong><span
            class="absolute right-5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl"
            :class="i === 1 ? 'bg-link/10 text-link' : 'bg-muted'"
            ><component :is="[UsersRound, UserCheck, UserMinus][i]" :size="19"
          /></span>
        </div>
      </div>
      <div class="panel overflow-auto!">
        <table class="data">
          <thead>
            <tr>
              <th
                v-for="key in [
                  'members.name',
                  'members.jobTitle',
                  'members.department',
                  'members.role',
                  'members.accountStatus',
                  'common.actions',
                ]"
                :key="key"
              >
                {{ t(key) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="m in members.slice(10 * (page - 1), page * 10)"
              :key="m.id"
            >
              <td>
                <div class="flex items-center gap-3">
                  <span
                    class="grid size-8 shrink-0 place-items-center rounded-full bg-link/10 font-medium text-link"
                    >{{ (m.name || m.email)[0]?.toUpperCase() }}</span
                  >
                  <div>
                    <span class="font-medium">{{
                      m.name || m.email.split("@")[0]
                    }}</span>
                    <span
                      v-if="m.userId === session.user?.id"
                      class="badge ml-1"
                      >{{ t("members.currentAccount") }}</span
                    >
                    <p class="text-xs text-muted-foreground">{{ m.email }}</p>
                  </div>
                </div>
              </td>
              <td>{{ m.title || "—" }}</td>
              <td>{{ m.departmentName || "—" }}</td>
              <td>{{ t("profile.roles." + m.role) }}</td>
              <td>
                <ElSwitch
                  :disabled="busy || session.user?.id === m.userId"
                  :model-value="m.status === 'enabled'"
                  @change="
                    (enabled) =>
                      mutate('PATCH', {
                        id: m.id,
                        role: m.role,
                        title: m.title,
                        departmentId: m.departmentId,
                        name: m.name || m.email.split('@')[0],
                        status: enabled ? 'enabled' : 'disabled',
                      })
                  "
                />
              </td>
              <td>
                <div class="flex">
                  <button
                    class="icon"
                    :title="t('members.editMember')"
                    @click="show(m)"
                  >
                    <Pencil /></button
                  ><button
                    class="icon"
                    :disabled="session.user?.id === m.userId"
                    @click="remove(m)"
                  >
                    <Trash2 />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <Pager v-model="page" :total="members.length" :size="10" /></div
    ></template>
    <div v-else class="grid gap-5 md:grid-cols-[260px_1fr]">
      <section class="panel p-2">
        <input
          class="field mb-3"
          type="search"
          :placeholder="t('admin.searchNameOrDescription')"
          v-model="search"
        />
        <button
          class="item w-full mb-1 py-3! text-left"
          :class="activeRole?.id === r.id && 'bg-muted'"
          v-for="r in roles"
          :key="r.id"
          @click="roleId = r.id"
        >
          <div class="min-w-0 flex-1">
            <strong>{{ r.name }}</strong>
            <p class="muted truncate">{{ r.description }}</p>
          </div>
          <small>{{
            t("admin.memberCount", { count: r.memberIds.length })
          }}</small>
        </button>
      </section>
      <section v-if="activeRole" class="panel p-5 min-h-[640px]">
        <div class="toolbar">
          <h2 class="font-semibold text-lg">{{ activeRole.name }}</h2>
          <small class="badge">{{
            t(
              activeRole.type === "system"
                ? "admin.systemRoleType"
                : "admin.customRoleType",
            )
          }}</small>
          <template v-if="activeRole.type !== 'system'">
            <button
              class="icon ml-auto"
              :title="t('profile.edit')"
              @click="show(activeRole)"
            >
              <Pencil />
            </button>
            <button
              class="icon"
              :title="t('common.delete')"
              @click="remove(activeRole)"
            >
              <Trash2 />
            </button>
          </template>
        </div>
        <p class="muted mt-2">{{ activeRole.description }}</p>
        <nav class="toolbar border-b mb-5 mt-4">
          <button
            class="p-3"
            :class="
              roleTab === key
                ? 'border-b-2 border-foreground font-medium'
                : 'muted'
            "
            v-for="key in ['members', 'models', 'quota']"
            :key="key"
            @click="roleTab = key"
          >
            {{ t("roleWorkspace." + key) }}
          </button>
        </nav>
        <template v-if="roleTab === 'members'">
          <div class="toolbar">
            <h3 class="font-medium mr-auto">{{ t("admin.roleMembers") }}</h3>
            <button
              class="btn"
              @click="
                selecting = false;
                role = { ...activeRole, memberIds: [...activeRole.memberIds] };
              "
            >
              <Plus />{{ t("admin.manageMembers") }}
            </button>
          </div>
          <p class="muted mb-4">{{ t("roleWorkspace.membersHint") }}</p>
          <div class="overflow-auto">
            <table class="data">
              <thead>
                <tr>
                  <th>{{ t("members.name") }}</th>
                  <th>{{ t("profile.email") }}</th>
                  <th>{{ t("members.department") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="m in participants.slice(10 * (page - 1), page * 10)"
                  :key="m.id"
                >
                  <td>{{ m.name || m.email.split("@")[0] }}</td>
                  <td>{{ m.email }}</td>
                  <td>{{ m.departmentName || t("members.unassigned") }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="muted p-8 text-center" v-if="!participants.length">
            {{ t("roleWorkspace.emptyMembers") }}
          </p>
          <Pager
            v-else
            v-model="page"
            :total="participants.length"
            :size="10"
          />
        </template>
        <RolePolicy
          v-else
          :key="activeRole.id + roleTab"
          :id="activeRole.id"
          :mode="roleTab"
          @saved="load"
        />
      </section>
    </div>
  </State>
  <ElDialog
    v-model="editing"
    :width="dialogInfo.width"
    class="organization-dialog"
    @opened="nameInput?.focus()"
    :title="action"
    @closed="form = blank()"
    ><p class="dialog-description">{{ t(dialogInfo.description) }}</p>
    <form
      class="grid gap-4"
      :class="view === 'members' && 'sm:grid-cols-2'"
      @submit.prevent="save"
    >
      <label class="label"
        >{{
          t(
            view === "members"
              ? "members.name"
              : view === "roles"
                ? "admin.name"
                : "organization.departmentName",
          )
        }}<input
          required
          class="field"
          ref="nameInput"
          v-model.trim="form.name"
          :placeholder="
            t(
              view === 'members'
                ? 'members.forExampleAlexChen'
                : view === 'roles'
                  ? 'admin.forExampleSkillDeveloper'
                  : 'organization.forExampleMarketing',
            )
          "
      /></label>
      <template v-if="view === 'members'">
        <label class="label"
          >{{ t("members.jobTitle")
          }}<input
            class="field"
            v-model="form.title"
            :placeholder="t('members.optionalForExampleProductManager')"
        /></label>
        <label class="label col-span-full"
          >{{ t("common.email")
          }}<input
            required
            type="email"
            :disabled="!!form.id"
            class="field"
            v-model.trim="form.email"
        /></label>
        <label v-if="!form.id" class="label col-span-full"
          >{{ t("members.initialPassword")
          }}<input
            required
            type="password"
            class="field"
            autocomplete="new-password"
            v-model="form.password"
            minlength="6"
            :placeholder="t('members.atLeast6Characters')"
          />
          <small class="text-xs font-normal text-muted-foreground">{{
            t("members.theMemberCanSignInWithTheir")
          }}</small></label
        >

        <label class="label"
          >{{ t("members.department")
          }}<select class="field" v-model="form.departmentId">
            <option :value="null">{{ t("members.unassigned") }}</option>
            <option v-for="d in departments" :key="d.id" :value="d.id">
              {{ d.name }}
            </option>
          </select></label
        >
        <label class="label"
          >{{ t("members.role")
          }}<select class="field" v-model="form.role">
            <option value="admin">{{ t("profile.roles.admin") }}</option>
            <option value="member">{{ t("profile.roles.member") }}</option>
          </select></label
        ></template
      >
      <label v-else-if="view === 'roles'" class="label"
        >{{ t("admin.description")
        }}<textarea
          class="field min-h-20"
          v-model="form.description"
          :placeholder="t('admin.optionalBrieflyDescribeWhatThisRoleIs')"
        />
      </label>
      <template v-else>
        <label class="label"
          >{{ t("organization.parentDepartment")
          }}<select class="field" v-model="form.parentId">
            <option :value="null">
              {{ t("organization.topLevelOrganization") }}
            </option>
            <option
              v-for="d in departments"
              :key="d.id"
              :disabled="d.id === form.id"
              :value="d.id"
            >
              {{ d.name }}
            </option>
          </select></label
        >
        <label class="label"
          >{{ t("organization.manager")
          }}<select class="field" v-model="form.leaderId">
            <option :value="null">{{ t("organization.notSet") }}</option>
            <option v-for="m in data.members" :key="m.id" :value="m.id">
              {{ m.name || m.email }}
            </option></select
          ><small class="text-xs font-normal text-muted-foreground">{{
            t("organization.selectADepartmentManagerFromTheMember")
          }}</small></label
        ></template
      >
      <div
        class="dialog-actions col-span-full mt-2"
        :class="view === 'roles' && 'border-t pt-4'"
      >
        <button type="button" class="btn cancel" @click="editing = false">
          {{ t("common.cancel") }}
        </button>
        <button class="btn solid" :disabled="busy || !form.name.trim()">
          <Plus v-if="!form.id" />{{
            t(form.id ? "common.saveChanges" : dialogInfo.submit)
          }}
        </button>
      </div>
    </form></ElDialog
  >
  <ElDialog
    :model-value="!!role"
    width="560"
    @close="role = undefined"
    :title="role?.name"
  >
    <template #header
      ><div v-if="role" class="flex items-center gap-2">
        <h2 class="truncate text-base font-medium leading-5">
          {{ role.name }}
        </h2>
        <span
          class="rounded-sm bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
          >{{
            t(
              role.type === "system"
                ? "admin.systemRoleType"
                : "admin.customRoleType",
            )
          }}</span
        >
      </div></template
    >
    <template v-if="role">
      <p class="dialog-description">
        {{ role.description || t("admin.noDescriptionYet") }}
      </p>
      <div
        class="mb-6 grid grid-cols-3 overflow-hidden rounded-[10px] border bg-muted/40"
      >
        <div
          v-for="[label, value] in [
            [
              'common.type',
              role.type === 'system'
                ? t('admin.systemRoleType')
                : t('admin.customRoleType'),
            ],
            [
              'admin.members',
              t('admin.memberCount', { count: role.memberIds.length }),
            ],
            [
              'admin.memberLimit',
              role.memberLimit == null
                ? t('admin.unlimited')
                : t('admin.memberCount', { count: role.memberLimit }),
            ],
          ] as const"
          :key="label"
          class="min-w-0 px-3 py-2.5 first:pl-0"
        >
          <p class="text-xs leading-[18px] text-muted-foreground">
            {{ t(label) }}
          </p>
          <p class="mt-0.5 truncate font-medium leading-5">{{ value }}</p>
        </div>
      </div>
      <div class="flex items-center justify-between">
        <h3 class="text-[15px] font-semibold leading-6">
          {{ t("admin.roleMembers") }}
        </h3>
        <button
          v-if="!selecting"
          class="btn min-h-8! text-xs"
          :disabled="busy"
          @click="pickMembers"
        >
          {{ t("admin.selectMembers") }}
        </button>
      </div>
      <div
        class="mt-3 overflow-hidden rounded-[10px] border bg-card"
        v-if="selecting"
      >
        <div class="border-b p-2.5">
          <p
            v-if="role.memberLimit === 1"
            class="px-1 pb-2 text-xs text-muted-foreground"
          >
            {{ t("admin.thisRoleAllowsExactlyOneMemberSaving") }}
          </p>
          <label class="relative block"
            ><Search
              :size="16"
              class="absolute left-3 top-2.5 text-muted-foreground" />
            <input
              class="field pl-9!"
              :placeholder="t('common.searchNameEmailOrDepartment')"
              :aria-label="t('common.searchMembers')"
              v-model="memberQuery"
          /></label>
        </div>
        <div class="max-h-56 overflow-y-auto">
          <button
            v-for="m in visibleMembers"
            :key="m.id"
            class="item gap-2.5 px-3 py-2.5"
            :class="draftMembers.includes(m.id) && 'bg-muted/50'"
            :aria-pressed="draftMembers.includes(m.id)"
            :disabled="busy"
            @click="toggleMember(m.id)"
          >
            <span
              class="grid size-8 shrink-0 place-items-center rounded-full bg-muted font-medium"
              >{{ (m.name || m.email)[0]?.toUpperCase() }}</span
            >
            <span class="min-w-0 flex-1"
              ><span class="block truncate font-medium">{{
                m.name || m.email.split("@")[0]
              }}</span
              ><span class="block truncate text-xs text-muted-foreground">{{
                m.email
              }}</span></span
            >
            <span
              class="grid size-4 place-items-center rounded border"
              :class="
                draftMembers.includes(m.id) &&
                'bg-primary text-primary-foreground'
              "
              ><Check v-if="draftMembers.includes(m.id)" :size="12"
            /></span>
          </button>
          <p v-if="!visibleMembers.length" class="muted p-8 text-center">
            {{ t("common.noMatchingMembers") }}
          </p>
        </div>
        <div class="toolbar justify-end border-t px-3 py-2.5">
          <span class="mr-auto text-[13px] text-muted-foreground">{{
            role.memberLimit === 1
              ? t(
                  draftMembers.length
                    ? "admin.oneMemberSelected"
                    : "admin.noMemberSelected",
                )
              : t("admin.selectedMemberCount", { count: draftMembers.length })
          }}</span>
          <button
            class="btn border-none"
            :disabled="busy"
            @click="selecting = false"
          >
            {{ t("common.cancel") }}
          </button>
          <button
            class="btn solid"
            :disabled="busy || !draftMembers.length"
            @click="saveMembers(draftMembers)"
          >
            {{ t(busy ? "admin.saving" : "admin.save") }}
          </button>
        </div>
      </div>
      <ul v-else-if="assignedMembers.length" class="mt-3 grid gap-1.5">
        <li
          v-for="m in assignedMembers"
          :key="m.id"
          class="flex items-center gap-2.5 rounded-[10px] border py-1.5 pl-2.5 pr-2"
        >
          <span
            class="grid size-8 shrink-0 place-items-center rounded-full bg-muted font-medium"
            >{{ (m.name || m.email)[0]?.toUpperCase() }}</span
          >
          <span class="min-w-0 flex-1"
            ><span class="block truncate font-medium">{{
              m.name || m.email.split("@")[0]
            }}</span
            ><span class="block truncate text-xs text-muted-foreground">{{
              m.email
            }}</span></span
          >
          <button
            v-if="role.memberLimit !== 1"
            class="icon size-7"
            :disabled="busy"
            :aria-label="t('admin.removeMember', { name: m.name || m.email })"
            @click="saveMembers(role.memberIds.filter((id) => id !== m.id))"
          >
            <X />
          </button>
        </li>
      </ul>
      <p
        v-else
        class="muted mt-3 rounded-[10px] border border-dashed px-3 py-7 text-center"
      >
        {{
          t(
            role.memberLimit === 1
              ? "admin.noSuperAdministratorAssignedYetSelectA"
              : "admin.noMembersYetClickSelectMembersTo",
          )
        }}
      </p>
    </template>
    <template #footer
      ><button class="btn mt-1 rounded-full!" @click="role = undefined">
        {{ t("admin.close") }}
      </button></template
    >
  </ElDialog>
</template>
