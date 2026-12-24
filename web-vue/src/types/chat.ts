export type MessagePart =
  | { type: "text"; text: string }
  | { type: "file"; filename?: string; mediaType: string; url: string }
  | { type: string; [key: string]: unknown };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  parts: MessagePart[];
  metadata?: Record<string, unknown>;
};

export type ChatSummary = {
  id: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
  visibility?: "private" | "public";
  sharedWithMe?: boolean;
};

export type ModelInfo = {
  id: string;
  name?: string;
  capabilities?: Record<string, unknown>;
};

export type ModelCatalog = {
  allowSwitch: boolean;
  defaultModelId: string | null;
  defaultImageModelId?: string | null;
  models: ModelInfo[];
};

export type MessageResponse = {
  isReadonly: boolean;
  messages: ChatMessage[];
  myRole?: "owner" | "collaborator" | null;
  participants?: unknown[];
  userId?: string | null;
  visibility: "private" | "public";
};
