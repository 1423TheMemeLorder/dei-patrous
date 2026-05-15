export async function POST(request: Request) {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  const bodyText = await request.text();

  const response = await fetch(`${apiBaseUrl}/auth/password-reset/consume`, {
    body: bodyText,
    headers: {
      "content-type": request.headers.get("content-type") ?? "application/json",
    },
    method: "POST",
  });

  const payload = await response.text();

  return new Response(payload, {
    headers: {
      "content-type": response.headers.get("content-type") ?? "application/json; charset=utf-8",
    },
    status: response.status,
  });
}
