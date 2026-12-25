import { computed, onUnmounted, ref, watch } from "vue";
import { useChatStore } from "../stores/chat";
import { useSessionStore } from "../stores/session";
import { request } from "./actions";
import { t } from "../i18n";

export function useCollaboration() {
  const chat = useChatStore(),
    session = useSessionStore();
  const online = ref<string[]>([]),
    typing = ref<string[]>([]);
  let timer: number | undefined,
    lastSent = 0;
  const room = computed(() =>
    chat.participants.length > 1 && !chat.isReadonly ? chat.chatId : "",
  );
  watch(
    room,
    (id, _, cleanup) => {
      online.value = [];
      typing.value = [];
      if (!id) return;
      const source = new EventSource("/api/chat/" + id + "/events");
      let refresh: number | undefined;
      for (const type of [
        "hello",
        "presence",
        "typing",
        "message",
        "run",
        "missing",
      ]) {
        source.addEventListener(type, (event) => {
          const data = JSON.parse((event as MessageEvent).data);
          if (data.onlineUserIds) online.value = data.onlineUserIds;
          if (data.typingUserIds) typing.value = data.typingUserIds;
          if (type === "typing")
            typing.value = [
              ...typing.value.filter((i) => i !== data.userId),
              ...(data.typing ? [data.userId] : []),
            ];
          if (type === "missing") {
            source.close();
            chat.isReadonly = true;
            chat.abortController?.abort();
          }
          if (
            (type === "message" || type === "run") &&
            data.actorId !== session.user?.id &&
            !chat.isBusy
          ) {
            clearTimeout(refresh);
            refresh = window.setTimeout(() => {
              if (!chat.isBusy && chat.chatId === id) void chat.openChat(id);
            }, 250);
          }
        });
      }
      cleanup(() => {
        source.close();
        clearTimeout(refresh);
        clearTimeout(timer);
        lastSent = 0;
      });
    },
    { immediate: true },
  );
  function changed() {
    const id = room.value;
    if (!id) return;
    const update = (typing: boolean) =>
      request("/api/chat/" + id + "/typing", "POST", { typing }).catch(
        () => {},
      );
    if (Date.now() - lastSent > 1500) {
      lastSent = Date.now();
      void update(true);
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      lastSent = 0;
      void update(false);
    }, 1800);
  }
  onUnmounted(() => clearTimeout(timer));
  const indicator = computed(() => {
    const people = chat.participants.filter(
      (m) => typing.value.includes(m.userId) && m.userId !== session.user?.id,
    );
    return people.length === 1
      ? t("chat.collab.typing", { name: people[0].name || t("common.user") })
      : people.length
        ? t("chat.collab.typingMultiple", { count: people.length })
        : "";
  });
  return { online, indicator, changed };
}
