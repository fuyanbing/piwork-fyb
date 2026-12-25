import { computed, ref, watch, nextTick, type Ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { t, theme } from "../i18n";
import { useChatStore } from "../stores/chat";
import { confirmAction, inputName, request, report } from "./actions";

const builtins = [
  "new",
  "clear",
  "rename",
  "model",
  "theme",
  "delete",
  "purge",
];
type Skill = { name: string; description: string; displayName?: string };
export function useCommands(
  draft: Ref<string>,
  textarea: Ref<HTMLTextAreaElement | undefined>,
  models: Ref<boolean>,
) {
  const chat = useChatStore();
  const router = useRouter();
  const skills = ref<Skill[]>([]);
  const selectedSkill = ref<Skill>();
  const commandIndex = ref(0);
  const dismissed = ref(false);
  const list = ref<HTMLElement>();
  const options = computed(() => {
    if (
      dismissed.value ||
      selectedSkill.value ||
      chat.isBusy ||
      !/^\/[^\s/]*$/.test(draft.value)
    )
      return [];
    const q = draft.value.slice(1).toLowerCase();
    const commands: Skill[] = builtins.map((name) => ({
      name,
      description: t("chatCommands." + name),
    }));
    const available = skills.value.filter((s) => !builtins.includes(s.name));
    return [...commands, ...available].filter((s) =>
      [s.name, s.displayName].some((name) => name?.toLowerCase().includes(q)),
    );
  });
  watch(draft, () => {
    commandIndex.value = 0;
    dismissed.value = false;
  });
  watch(
    () => chat.chatId,
    () => {
      selectedSkill.value = undefined;
      dismissed.value = false;
    },
  );
  async function choose(item: Skill) {
    const id = chat.chatId;
    draft.value = "";
    textarea.value?.focus();
    switch (item.name) {
      case "new":
        if (router.currentRoute.value.name === "home") chat.newChat();
        else await router.push("/");
        break;
      case "clear":
        chat.messages = [];
        chat.error = "";
        break;
      case "rename": {
        if (!id || !chat.isOwner) {
          ElMessage.info(t("chat.renameFromSidebar"));
          return;
        }
        const name = await inputName(
          t("chatCommands.rename"),
          chat.chats.find((c) => c.id === id)?.title,
          256,
        );
        if (name) await chat.renameChat(id, name);
        break;
      }
      case "theme":
        theme.value = document.documentElement.classList.contains("dark")
          ? "light"
          : "dark";
        break;
      case "model":
        models.value = true;
        break;
      case "delete":
        if (
          !chat.isOwner ||
          !(await confirmAction(t("chat.deleteChatConfirm")))
        )
          return;
        await chat.deleteChat(id);
        await router.replace("/");
        break;
      case "purge":
        if (!(await confirmAction(t("chat.deleteAllChatsConfirm")))) return;
        await request("/api/history", "DELETE");
        chat.newChat();
        await router.replace("/");
        await chat.loadHistory();
        ElMessage.success(t("chat.allChatsDeleted"));
        break;
      default:
        selectedSkill.value = item;
    }
  }
  function navigate(e: KeyboardEvent) {
    if (
      e.isComposing ||
      e.keyCode === 229 ||
      e.shiftKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return false;
    if (e.key === "Backspace" && !draft.value && selectedSkill.value) {
      e.preventDefault();
      draft.value = "/" + selectedSkill.value.name;
      selectedSkill.value = undefined;
      return true;
    }
    const length = options.value.length;
    if (!length) return false;
    switch (e.key) {
      case "Escape":
        dismissed.value = true;
        break;
      case "ArrowUp":
      case "ArrowDown":
        commandIndex.value =
          (commandIndex.value + (e.key === "ArrowUp" ? -1 : 1) + length) %
          length;
        nextTick(() =>
          list.value?.children[commandIndex.value]?.scrollIntoView({
            block: "nearest",
          }),
        );
        break;
      case "Enter":
      case "Tab": {
        const option = options.value[commandIndex.value];
        if (!option) return false;
        void choose(option).catch(report);
        break;
      }
      default:
        return false;
    }
    e.preventDefault();
    return true;
  }
  return {
    options,
    skills,
    selectedSkill,
    commandIndex,
    list,
    choose,
    navigate,
  };
}
