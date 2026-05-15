import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

export const SESSION_COOKIE_NAME = "dei_patrous_session";

export type WebSession = {
  account: {
    email: string;
    id: string;
    name: string;
    role: "admin" | "customer";
  };
  client: {
    accessEndsAt: string | null;
    devices: number;
    email: string;
    id: string;
    name: string;
    plan: string;
    region: string;
    status: string;
  } | null;
  createdAt: string;
  expiresAt: string;
  role: "admin" | "customer";
};

export function defaultRedirectForRole(role: WebSession["role"]) {
  return role === "admin" ? "/dashboard" : "/portal";
}

export async function readSessionToken() {
  return (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getSession(): Promise<WebSession | null> {
  const token = await readSessionToken();
  if (!token) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/session`, {
      cache: "no-store",
      headers: {
        authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as { session: WebSession };
    return payload.session;
  } catch {
    return null;
  }
}

export async function requireSession(role: WebSession["role"], nextPath: string) {
  const session = await getSession();

  if (!session || session.role !== role) {
    const params = new URLSearchParams({ next: nextPath, role });
    redirect(`/sign-in?${params.toString()}`);
  }

  return session;
}

export async function apiFetchJson<T>(path: string, fallback: T): Promise<T> {
  const token = await readSessionToken();
  if (!token) {
    return fallback;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      headers: {
        authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return fallback;
    }

    return (await response.json()) as T;
  } catch {
    return fallback;
  }
}
