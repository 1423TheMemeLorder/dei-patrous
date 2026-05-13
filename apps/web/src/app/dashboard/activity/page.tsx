import { apiFetchJson } from "../../_lib/auth";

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
  const payload = await apiFetchJson<{ events: ActivityEvent[] }>("/activity", { events: [] });
  return payload.events;
}

export default async function ActivityPage() {
  const events = await getEvents();
  return <ActivityView events={events} />;
}
