import { ref, watch, type Ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { t } from "../i18n";
import { apiFetch } from "../api/client";
export function report(err: unknown) {
  if (err !== "cancel" && err !== "close")
    ElMessage.error(
      err instanceof Error ? err.message : t("chat.failedExecuteAction"),
    );
}
export async function confirmAction(title: string, details: string = title) {
  return ElMessageBox.confirm(details, title, {
    confirmButtonText: t("common.delete"),
    cancelButtonText: t("common.cancel"),
    customClass: "destructive",
    showClose: false,
  }).then(
    () => true,
    () => false,
  );
}
export async function inputName(title: string, initial = "", limit = 128) {
  const result = await ElMessageBox.prompt("", title, {
    inputValue: initial,
    confirmButtonText: t("profile.save"),
    cancelButtonText: t("common.cancel"),
    inputValidator: (v) => Boolean(v?.trim()) && v.trim().length <= limit,
  }).catch(() => null);
  return result?.value.trim();
}
export function useResource<T>(url: () => string, initial: T) {
  const data = ref(initial) as Ref<T>;
  const loading = ref(false),
    error = ref("");
  let version = 0;
  async function load() {
    const id = ++version;
    error.value = "";
    loading.value = true;
    try {
      const result = await apiFetch<T>(url());
      if (id === version) data.value = result;
    } catch (e) {
      if (id === version)
        error.value =
          e instanceof Error ? e.message : t("chat.failedExecuteAction");
    } finally {
      if (id === version) loading.value = false;
    }
  }
  watch(
    url,
    () => {
      data.value = initial;
      void load();
    },
    { immediate: true },
  );
  return { data, loading, error, load };
}
export async function request<T = unknown>(
  url: string,
  method: string,
  body?: unknown,
) {
  return apiFetch<T>(url, {
    method,
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
}
export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success(t("chat.copied"));
  } catch {
    ElMessage.error(t("chat.copyFailed"));
  }
}
