import { defineStore } from "pinia";
import { apiFetch } from "../api/client";
import { request, confirmAction } from "../composables/actions";
import { t } from "../i18n";
export type Project = {
  id: string;
  name: string;
  updatedAt: string;
  isOwner: boolean;
  userId: string;
};
export const useProjects = defineStore("projects", {
  state: () => ({
    dialog: null as null | { project?: Project; finish: (id?: string) => void },
    list: [] as Project[],
    loading: false,
    error: "",
  }),
  actions: {
    async load() {
      this.loading = true;
      this.error = "";
      try {
        this.list = (
          await apiFetch<{ projects: Project[] }>("/api/projects")
        ).projects;
      } catch (e) {
        this.error = e instanceof Error ? e.message : t("projects.readFailed");
      } finally {
        this.loading = false;
      }
    },
    create() {
      return new Promise<string | undefined>((finish) => {
        this.dialog = { finish };
      });
    },
    rename(project: Project) {
      this.dialog = { project, finish: () => {} };
    },
    closeDialog(id?: string) {
      this.dialog?.finish(id);
      this.dialog = null;
    },
    async saveProject(name: string) {
      const current = this.dialog?.project;
      let id: string | undefined;
      if (current) {
        if (name !== current.name)
          await request("/api/projects/" + current.id, "PATCH", { name });
      } else {
        const { project } = await request<{ project: Project }>(
          "/api/projects",
          "POST",
          { name },
        );
        id = project.id;
      }
      this.closeDialog(id);
      await this.load();
    },
    async remove(project: Project) {
      if (
        !(await confirmAction(
          t("projects.deleteConfirmTitle"),
          t("projects.deleteConfirmDescription", { name: project.name }),
        ))
      )
        return false;
      await request("/api/projects/" + project.id, "DELETE");
      await this.load();
      return true;
    },
  },
});
