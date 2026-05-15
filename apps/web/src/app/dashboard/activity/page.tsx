import type { Metadata } from "next";
import { apiFetchJson } from "../../_lib/auth";
import ActivityView from "./ActivityView";

export const metadata: Metadata = {
  title: "Event Log",
};

type Event = {
  id: string;
  type: string;
  severity: string;
  message: string;
  nodeLabel: string | null;
  clientEmail: string | null;
  sourceIp: string | null;
  createdAt: string;
};

export default async function ActivityPage() {
  const data = await apiFetchJson<{ events: Event[] }>("/activity", { events: [] });
  return <ActivityView events={data.events} />;
}
