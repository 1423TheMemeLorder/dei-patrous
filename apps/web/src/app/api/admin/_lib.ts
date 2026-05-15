import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "../../_lib/auth";

function jsonResponse(
  body: string,
  headers: {
    contentDisposition?: string | null;
    contentType: string | null;
    deviceId?: string | null;
  },
  status: number,
) {
  const responseHeaders = new Headers({
    "content-type": headers.contentType ?? "application/json; charset=utf-8",
  });

  if (headers.contentDisposition) {
    responseHeaders.set("content-disposition", headers.contentDisposition);
  }

  if (headers.deviceId) {
    responseHeaders.set("x-device-id", headers.deviceId);
  }

  return new Response(body, {
    headers: responseHeaders,
    status,
  });
}

export async function proxySessionRequest(request: Request, path: string) {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }

  const bodyText =
    request.method === "GET" || request.method === "HEAD" ? null : await request.text();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...(bodyText === null ? {} : { body: bodyText }),
    headers: {
      authorization: `Bearer ${token}`,
      ...(request.headers.get("content-type")
        ? { "content-type": request.headers.get("content-type") ?? "application/json" }
        : {}),
    },
    method: request.method,
  });

  const payload = await response.text();

  return jsonResponse(
    payload,
    {
      contentDisposition: response.headers.get("content-disposition"),
      contentType: response.headers.get("content-type"),
      deviceId: response.headers.get("x-device-id"),
    },
    response.status,
  );
}

export const proxyAdminRequest = proxySessionRequest;
