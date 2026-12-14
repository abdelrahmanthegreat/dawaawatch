import { ensureSeeded } from "@/db/seed";
import { authenticate } from "@/server/auth";
import { jsonWithRequestId, serverError } from "@/server/http";
import { getRisks, scopeFromParams } from "@/server/queries";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  try {
    await ensureSeeded();
    const scope = scopeFromParams(new URL(request.url).searchParams);
    if (!scope.governorate) return Response.json({ detail: "governorate_required" }, { status: 400 });
    const result = await getRisks(scope);
    if (!result) return Response.json({ detail: "governorate_not_found" }, { status: 404 });
    return jsonWithRequestId(request, result);
  } catch (error) { return serverError(request, error); }
}
