import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import {
  checkShareInvite as checkChat,
  getChatAccess,
  getChatShareSummary,
} from "@/lib/db/chat-share-queries";
import { getMemberByUserId } from "@/lib/db/organization-queries";
import { checkShareInvite as checkProject } from "@/lib/db/project-share-queries";

const input = z.object({
  id: z.uuid(),
  kind: z.enum(["chat", "project"]),
  token: z.string().min(1).max(128),
});

function invalid() {
  return Response.json({ valid: false });
}

// Preview only. Joining and forking recheck the invite and membership separately.
export async function POST(request: Request) {
  const session = await auth();
  const body = input.safeParse(await request.json().catch(() => null));
  if (!session?.user?.id || !body.success) {
    return invalid();
  }

  const { id, kind, token } = body.data;
  const userId = session.user.id;
  const check = kind === "project" ? checkProject : checkChat;
  if (!(await check(id, token))) {
    return invalid();
  }

  const enabled = (await getMemberByUserId(userId))?.status === "enabled";
  if (kind === "project" || !enabled) {
    return Response.json({ enabled, valid: kind === "chat" || enabled });
  }

  const [summary, access] = await Promise.all([
    getChatShareSummary(id),
    getChatAccess(id, userId),
  ]);
  if (!summary) {
    return invalid();
  }

  return Response.json({
    enabled,
    isMember: Boolean(access?.isOwner || access?.isCollaborator),
    messageCount: summary.messageCount,
    ownerImage: summary.ownerImage,
    ownerName: summary.ownerName,
    participantCount: summary.collaboratorCount + 1,
    title: summary.title,
    valid: true,
  });
}
