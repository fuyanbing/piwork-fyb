import { auth } from "@/app/(auth)/auth";
import { getMemberByUserId } from "@/lib/db/organization-queries";
import { ChatbotError } from "@/lib/errors";
import { getSearchCapability } from "@/lib/search/capability";

/** Members see availability only, without provider settings or credentials. */
export async function GET() {
  const session = await auth();
  if (session?.user?.type !== "regular") {
    return new ChatbotError("unauthorized:chat").toResponse();
  }
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const member = await getMemberByUserId(session.user.id);
    if (member?.status !== "enabled") {
      return new ChatbotError("forbidden:chat").toResponse();
    }
    const capability = await getSearchCapability();
    return Response.json({ available: capability.capable }, { headers });
  } catch {
    return Response.json({ available: false }, { headers, status: 503 });
  }
}
