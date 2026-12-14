import { ensureSeeded } from "@/db/seed";
import { issueToken, verifyCredentials } from "@/server/auth";
import { serverError } from "@/server/http";

export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json() as { username?: string; password?: string };
    if (!body.username || !body.password) return Response.json({ detail: "invalid_credentials" }, { status: 401 });
    const user = await verifyCredentials(body.username, body.password);
    if (!user) return Response.json({ detail: "invalid_credentials" }, { status: 401 });
    return Response.json(await issueToken(user));
  } catch (error) {
    return serverError(request, error);
  }
}
