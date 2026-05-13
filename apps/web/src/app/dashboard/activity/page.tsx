import ActivityView from "./ActivityView";

export const dynamic = "force-dynamic";

type ActivityEvent = {
  id: string;
  type: string;
  severity: string;
  message: string;
  nodeLabel: string | null;
  clientEmail: string | null;
  sourceIp: string | null;
  createdAt: string;
};

async function getEvents(): Promise<ActivityEvent[]> {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  try {
    const res = await fetch(`${apiBaseUrl}/activity`, { cache: "no-store" });
    if (!res.ok) return [];
    const payload = (await res.json()) as { events: ActivityEvent[] };
    return payload.events;
  } catch {
    return [];
  }
}

export default async function ActivityPage() {
  const events = await getEvents();
  return <ActivityView events={events} />;
}
