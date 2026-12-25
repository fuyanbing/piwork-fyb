import { defineStore } from "pinia";
import { apiFetch } from "../api/client";
import { inputName, request, confirmAction } from "../composables/actions";
import { t } from "../i18n";
export type Project = {
  id: string;
  name: string;
  updatedAt: string;
  isOwner: boolean;
  userId: string;
};
export const useProjects = defineStore("projects", {
  state: () => ({ list: [] as Project[], loading: false, error: "" }),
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
    async create() {
      const name = await inputName(t("projects.createTitle"));
      if (!name) return;
      const { project } = await request<{ project: Project }>(
        "/api/projects",
        "POST",
        { name },
      );
      await this.load();
      return project.id;
    },
    async rename(project: Project) {
      const name = await inputName(t("projects.renameTitle"), project.name);
      if (!name || name === project.name) return;
      await request("/api/projects/" + project.id, "PATCH", { name });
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
