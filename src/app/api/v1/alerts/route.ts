import { ensureSeeded } from "@/db/seed";
import { authenticate } from "@/server/auth";
import { jsonWithRequestId, serverError } from "@/server/http";
import { getAlerts, scopeFromParams } from "@/server/queries";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  try {
    await ensureSeeded();
    const params = new URL(request.url).searchParams;
    const requestedLimit = Number(params.get("limit") || 50);
    const limit = Math.trunc(Number.isFinite(requestedLimit) ? requestedLimit : 50);
    const alerts = await getAlerts(scopeFromParams(params), params.get("severity") || "", limit);
    return jsonWithRequestId(request, alerts);
  } catch (error) { return serverError(request, error); }
}
