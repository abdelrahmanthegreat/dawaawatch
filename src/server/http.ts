export function requestId(request: Request) {
  return request.headers.get("x-request-id") || `req_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
}

export function serverError(request: Request, error: unknown) {
  const id = requestId(request);
  console.error(`[${id}]`, error);
  return Response.json({ detail: "internal_error", request_id: id }, { status: 500, headers: { "x-request-id": id } });
}

export function jsonWithRequestId(request: Request, data: unknown, init?: ResponseInit) {
  const id = requestId(request);
  const headers = new Headers(init?.headers);
  headers.set("x-request-id", id);
  return Response.json(data, { ...init, headers });
}
