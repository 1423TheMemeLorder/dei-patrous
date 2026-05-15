import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME, type WebSession } from "../../../_lib/auth";

export async function POST(request: Request) {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  const bodyText = await request.text();
  const response = await fetch(`${apiBaseUrl}/auth/sign-in`, {
    body: bodyText,
    headers: {
      "content-type": request.headers.get("content-type") ?? "application/json",
    },
    method: "POST",
  });

  const payloadText = await response.text();

  if (!response.ok) {
    return new Response(payloadText, {
      headers: {
        "content-type": response.headers.get("content-type") ?? "application/json; charset=utf-8",
      },
      status: response.status,
    });
  }

  const payload = JSON.parse(payloadText) as { session: WebSession; token: string };
  (await cookies()).set(SESSION_COOKIE_NAME, payload.token, {
    expires: new Date(payload.session.expiresAt),
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return Response.json({ session: payload.session });
}
