import { redirect } from "next/navigation";
import { LandingClient } from "./LandingClient";
import "./landing.css";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

type PublicSettingsResponse = {
  settings: {
    loginPageAsLandingPage: boolean;
    publicLandingPageEnabled: boolean;
  };
};

async function getPublicSettings(): Promise<PublicSettingsResponse["settings"]> {
  try {
    const response = await fetch(`${API_BASE_URL}/settings/public`, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Settings unavailable");
    }

    const payload = (await response.json()) as PublicSettingsResponse;
    return payload.settings;
  } catch {
    return {
      loginPageAsLandingPage: false,
      publicLandingPageEnabled: true,
    };
  }
}

export default async function HomePage() {
  const settings = await getPublicSettings();

  if (!settings.publicLandingPageEnabled || settings.loginPageAsLandingPage) {
    redirect("/sign-in");
  }

  return <LandingClient />;
}
