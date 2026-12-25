<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  Plus,
  Building2,
  UsersRound,
  Pencil,
  Trash2,
  ShieldCheck,
} from "lucide-vue-next";
import { ElDialog, ElSwitch } from "element-plus";
import { useSessionStore } from "../../stores/session";
import { request, confirmAction, useResource } from "../../composables/actions";
import State from "../../components/State.vue";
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
  policy = ref(""),
  busy = ref(false);
const editing = ref(false),
  role = ref<Role>(),
  memberQuery = ref("");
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
  policy.value = "";
  role.value = undefined;
  selected.value = "";
});
</script>
<template>
  <header class="toolbar">
    <h1 class="heading flex-1">{{ title }}</h1>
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
            ? "admin.createAndManageRolesAndAssignMembers"
            : "organization.manageTheCompanySDepartmentHierarchyAnd",
      )
    }}
  </p>
  <input
    class="field mb-5 max-w-sm"
    v-model="search"
    type="search"
    :placeholder="
      t(
        view === 'members'
          ? 'common.searchNameEmailOrDepartment'
          : view === 'roles'
            ? 'admin.searchRoles'
            : 'organization.searchDepartments',
      )
    "
  />
  <State :loading="loading" :error="error" @retry="load">
    <div
      v-if="view === 'organization'"
      class="grid gap-4 md:grid-cols-[290px_1fr]"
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
            <span class="flex-1">{{ department.name }}</span
            ><button class="icon" @click="show(department)"><Pencil /></button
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
    <div class="panel overflow-auto!" v-else-if="view === 'members'">
      <table class="data">
        <thead>
          <tr>
            <th
              v-for="key in [
                'members.name',
                'common.email',
                'members.department',
                'members.jobTitle',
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
          <tr v-for="m in members" :key="m.id">
            <td>
              {{ m.name || m.email.split("@")[0] }}
              <span v-if="m.userId === session.user?.id" class="badge">{{
                t("members.currentAccount")
              }}</span>
            </td>
            <td>{{ m.email }}</td>
            <td>{{ m.departmentName || "—" }}</td>
            <td>{{ m.title || "—" }}</td>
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
    </div>
    <section class="panel" v-else>
      <h2 class="panel-title">{{ t("admin.roleList") }}</h2>
      <div class="row py-5!" v-for="r in roles" :key="r.id">
        <ShieldCheck :size="22" />
        <div class="min-w-[140px] flex-1">
          <strong>{{ r.name }}</strong>
          <small class="badge">{{
            t(
              r.type === "system"
                ? "admin.systemRoleType"
                : "admin.customRoleType",
            )
          }}</small>
          <p class="muted mt-1">{{ r.description }}</p>
        </div>
        <button
          class="btn"
          @click="
            memberQuery = '';
            role = { ...r, memberIds: [...r.memberIds] };
          "
        >
          <UsersRound />{{
            t("admin.memberCount", { count: r.memberIds.length })
          }}
        </button>
        <button class="btn" @click="policy = r.id">
          {{ t("roleWorkspace.modelRules") }} · {{ t("roleWorkspace.quota") }}
        </button>
        <template v-if="r.type !== 'system'"
          ><button class="icon" @click="show(r)"><Pencil /></button
          ><button class="icon" @click="remove(r)"><Trash2 /></button
        ></template>
      </div>
    </section>
  </State>
  <ElDialog v-model="editing" :title="action" @closed="form = blank()"
    ><form class="grid gap-4" @submit.prevent="save">
      <label class="label"
        >{{
          t(
            view === "members"
              ? "members.name"
              : view === "roles"
                ? "admin.name"
                : "organization.departmentName",
          )
        }}<input required class="field" v-model.trim="form.name"
      /></label>
      <template v-if="view === 'members'">
        <label class="label"
          >{{ t("common.email")
          }}<input
            required
            type="email"
            :disabled="!!form.id"
            class="field"
            v-model.trim="form.email"
        /></label>
        <label v-if="!form.id" class="label"
          >{{ t("members.initialPassword")
          }}<input
            required
            type="password"
            class="field"
            autocomplete="new-password"
            v-model="form.password"
            minlength="6"
        /></label>
        <label class="label"
          >{{ t("members.jobTitle") }}<input class="field" v-model="form.title"
        /></label>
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
        }}<textarea class="field" v-model="form.description" />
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
            </option>
          </select></label
        > </template
      ><button class="btn solid" :disabled="busy">
        {{ t("common.saveChanges") }}
      </button>
    </form></ElDialog
  >
  <ElDialog
    :model-value="!!role"
    @close="role = undefined"
    :title="t('admin.manageMembers')"
  >
    <template v-if="role"
      ><input
        class="field mb-3"
        :placeholder="t('common.searchMembers')"
        v-model="memberQuery"
      />
      <div class="max-h-[45vh] overflow-auto">
        <label
          class="item"
          v-for="m in data.members.filter((m) =>
            matches(memberQuery, m.email, m.name),
          )"
          :key="m.id"
          ><input type="checkbox" v-model="role.memberIds" :value="m.id" />{{
            m.name || m.email
          }}</label
        >
      </div>
      <button
        class="btn solid mt-3"
        :disabled="busy"
        @click="
          mutate(
            'PUT',
            { memberIds: role.memberIds },
            '/' + role.id + '/members',
          )
        "
      >
        {{ t("common.saveChanges") }}
      </button></template
    >
  </ElDialog>
  <RolePolicy v-if="policy" :id="policy" @close="policy = ''" @saved="load" />
</template>
