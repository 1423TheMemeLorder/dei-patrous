function jsonResponse(body: string, status: number, contentType: string | null) {
  return new Response(body, {
    headers: {
      "content-type": contentType ?? "application/json; charset=utf-8",
    },
    status,
  });
}

export async function proxyAdminRequest(request: Request, path: string) {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  const bodyText = await request.text();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    body: bodyText,
    headers: {
      "content-type": request.headers.get("content-type") ?? "application/json",
    },
    method: request.method,
  });

  const payload = await response.text();

  return jsonResponse(payload, response.status, response.headers.get("content-type"));
}