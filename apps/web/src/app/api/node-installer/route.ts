import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "../../_lib/auth";

const defaultPayload = {
  city: "Frankfurt",
  countryCode: "DE",
  countryName: "Germany",
  expiresInHours: "24",
  label: "Germany bootstrap node",
};

export async function GET(request: Request) {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const url = new URL(request.url);

  const payload = {
    city: url.searchParams.get("city") ?? defaultPayload.city,
    countryCode: url.searchParams.get("countryCode") ?? defaultPayload.countryCode,
    countryName: url.searchParams.get("countryName") ?? defaultPayload.countryName,
    expiresInHours: url.searchParams.get("expiresInHours") ?? defaultPayload.expiresInHours,
    label: url.searchParams.get("label") ?? defaultPayload.label,
  };

  const response = await fetch(`${apiBaseUrl}/vpn/installers/script`, {
    body: JSON.stringify(payload),
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      "content-type": "application/json",
    },
    method: "POST",
  });

  const body = await response.text();

  if (!response.ok) {
    return new Response(body, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
      },
      status: response.status,
    });
  }

  const fileName = `dei-patrous-node-${payload.countryCode.toLowerCase()}-${payload.city
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.sh`;

  return new Response(body, {
    headers: {
      "content-disposition": `attachment; filename="${fileName}"`,
      "content-type": "text/x-shellscript; charset=utf-8",
    },
    status: 200,
  });
}
