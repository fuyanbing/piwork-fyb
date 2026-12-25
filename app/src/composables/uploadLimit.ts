import { ElMessage } from "element-plus";
import { useResource } from "./actions";
import { t } from "../i18n";
export function useUploadLimit() {
  const { data } = useResource(() => "/api/upload-settings", {
    maxFileSizeMB: 0,
  });
  function withinLimit(files: File[]) {
    const maxMB = data.value.maxFileSizeMB;
    if (!maxMB) return true;
    const file = files.find((item) => item.size > maxMB * 1024 * 1024);
    if (!file) return true;
    ElMessage.warning(t("documents.fileLimit", { name: file.name, maxMB }));
    return false;
  }
  return { maxSize: data, withinLimit };
}
