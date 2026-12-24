import { compare, hash } from "bcrypt-ts";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import { getMemberByUserId } from "@/lib/db/organization-queries";
import { getProfile, updateProfileName, updateProfilePassword } from "@/lib/db/profile-queries";
import { getUserById } from "@/lib/db/queries";

async function authorizedUser() {
  const session = await auth();
  if (session?.user?.type !== "regular") return null;
  const member = await getMemberByUserId(session.user.id);
  if (member?.status === "disabled") return null;
  return session.user;
}

export async function GET() {
  const user = await authorizedUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const profile = await getProfile(user.id);
  if (!profile) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ profile }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: Request) {
  const user = await authorizedUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const input = await request.json().catch(() => null);
  const parsed = z.union([
    z.object({ name: z.string().trim().min(1).max(64) }).strict(),
    z.object({
      currentPassword: z.string().min(1).max(1024),
      newPassword: z.string().min(8).refine((value) => new TextEncoder().encode(value).length <= 72),
    }).strict(),
  ]).safeParse(input);
  if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });

  if ("name" in parsed.data) {
    await updateProfileName(user.id, parsed.data.name);
  } else {
    const account = await getUserById(user.id);
    if (!account?.password || !(await compare(parsed.data.currentPassword, account.password))) {
      return Response.json({ error: "wrongPassword" }, { status: 400 });
    }
    const changed = await updateProfilePassword(user.id, account.password, await hash(parsed.data.newPassword, 10));
    if (!changed) return Response.json({ error: "wrongPassword" }, { status: 400 });
  }
  revalidatePath("/", "layout");
  return Response.json({ success: true });
}
