import { reactive } from "vue";
import type { MessagePart } from "../types/chat";

export type Artifact = {
  id: string;
  kind: string;
  title: string;
  content: string;
  streaming: boolean;
};

export function documentResult(part: MessagePart) {
  if (
    ![
      "tool-createDocument",
      "tool-updateDocument",
      "tool-editDocument",
      "tool-requestSuggestions",
    ].includes(part.type)
  )
    return;
  const result = part.output as Partial<Artifact> | undefined;
  if (
    !result ||
    typeof result.id !== "string" ||
    typeof result.title !== "string"
  )
    return;
  return {
    id: result.id,
    title: result.title,
    kind: result.kind || "text",
    content: "",
    streaming: false,
  };
}

// The stream sends text increments and complete code, sheet or image snapshots.
export function artifactReader(show: (doc: Artifact) => void) {
  let kind = "text";
  let current: Artifact | undefined;
  return (type: string, value: unknown) => {
    if (type === "data-kind" && typeof value === "string") kind = value;
    if (type === "data-id" && typeof value === "string") {
      current = reactive({
        id: value,
        title: "",
        kind,
        streaming: true,
        content: "",
      });
      show(current);
      return;
    }
    if (!current) return;
    switch (type) {
      case "data-title":
        if (typeof value === "string") current.title = value;
        break;
      case "data-clear":
        current.content = "";
        current.streaming = true;
        break;
      case "data-textDelta":
        if (typeof value === "string") current.content += value;
        break;
      case "data-codeDelta":
      case "data-sheetDelta":
      case "data-imageDelta":
        if (typeof value === "string") current.content = value;
        break;
      case "data-finish":
        current.streaming = false;
        current = undefined;
        break;
    }
  };
}
