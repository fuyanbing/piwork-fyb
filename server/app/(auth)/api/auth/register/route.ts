import { z } from "zod";
import { createUser, getUser } from "@/lib/db/queries";
import { signIn } from "../../../auth";

const schema = z.object({
  email: z.email(),
  password: z.string().min(6),
}).strict();

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const parsed = schema.safeParse(input);
  if (!parsed.success) return Response.json({ error: "invalid_data" }, { status: 400 });

  try {
    const [existing] = await getUser(parsed.data.email);
    if (existing) return Response.json({ error: "user_exists" }, { status: 409 });
    await createUser(parsed.data.email, parsed.data.password);
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
    return Response.json({ success: true }, { status: 201 });
  } catch {
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
