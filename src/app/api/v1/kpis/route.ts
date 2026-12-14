import { ensureSeeded } from "@/db/seed";
import { authenticate } from "@/server/auth";
import { jsonWithRequestId, serverError } from "@/server/http";
import { getKpis, scopeFromParams } from "@/server/queries";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  try {
    await ensureSeeded();
    return jsonWithRequestId(request, await getKpis(scopeFromParams(new URL(request.url).searchParams)));
  } catch (error) { return serverError(request, error); }
}
