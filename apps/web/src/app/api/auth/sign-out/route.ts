import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "../../../_lib/auth";

export async function POST() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";

  if (token) {
    await fetch(`${apiBaseUrl}/auth/sign-out`, {
      headers: {
        authorization: `Bearer ${token}`,
      },
      method: "POST",
    });
  }

  (await cookies()).delete(SESSION_COOKIE_NAME);

  return Response.json({ ok: true });
}
