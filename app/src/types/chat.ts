export type ChatFile = { filename: string; url: string; mediaType: string };
export type ChatSource = {
  title: string;
  url: string;
  snippet?: string;
  publishedAt?: string;
};
export type MessagePart = {
  type: string;
  id?: string;
  text?: string;
  state?: string;
  durationMs?: number;
  startedAt?: number;
  data?: Record<string, unknown>;
  filename?: string;
  mediaType?: string;
  url?: string;
  title?: string;
  toolCallId?: string;
  toolName?: string;
  approval?: { id: string; approved?: boolean };
  input?: unknown;
  output?: unknown;
  errorText?: string;
  inputText?: string;
};
export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  parts: MessagePart[];
  metadata?: Record<string, unknown>;
};
export type ChatSummary = {
  id: string;
  title: string;
  sharedWithMe?: boolean;
  snippet?: string;
  createdAt?: string;
};
export type ModelInfo = {
  id: string;
  name?: string;
  provider?: string;
  capabilities?: Record<string, unknown>;
};
export type ModelCatalog = {
  allowSwitch: boolean;
  defaultModelId: string | null;
  models: ModelInfo[];
};
export type Participant = {
  userId: string;
  name: string | null;
  image?: string;
  title?: string;
};
export type MessageResponse = {
  isReadonly: boolean;
  messages: ChatMessage[];
  myRole?: "owner" | "collaborator" | null;
  participants?: Participant[];
  visibility: "private" | "public";
};
