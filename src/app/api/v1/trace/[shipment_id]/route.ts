import { ensureSeeded } from "@/db/seed";
import { authenticate } from "@/server/auth";
import { jsonWithRequestId, serverError } from "@/server/http";
import { getTrace } from "@/server/queries";

export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{ shipment_id: string }> }) {
  const auth = await authenticate(request);
  if (auth.response) return auth.response;
  try {
    await ensureSeeded();
    const { shipment_id } = await context.params;
    const trace = await getTrace(shipment_id);
    if (!trace) return Response.json({ detail: "shipment_not_found", shipment_id }, { status: 404 });
    return jsonWithRequestId(request, trace);
  } catch (error) { return serverError(request, error); }
}
