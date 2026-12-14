import { ensureSeeded } from "@/db/seed";
import { authenticate } from "@/server/auth";
import { jsonWithRequestId, serverError } from "@/server/http";
import { getMapRisk, scopeFromParams } from "@/server/queries";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  try {
    await ensureSeeded();
    const scope = scopeFromParams(new URL(request.url).searchParams);
    return jsonWithRequestId(request, await getMapRisk(scope));
  } catch (error) { return serverError(request, error); }
}
