import IpPoolsView from "./IpPoolsView";

export const dynamic = "force-dynamic";

type IpPool = {
  id: string;
  name: string;
  cidr: string;
  gateway: string;
  countryCode: string;
  region: string;
  status: string;
  assignedIps: number;
  totalIps: number;
  createdAt: string;
};

async function getPools(): Promise<IpPool[]> {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  try {
    const res = await fetch(`${apiBaseUrl}/ip-pools`, { cache: "no-store" });
    if (!res.ok) return [];
    const payload = (await res.json()) as { pools: IpPool[] };
    return payload.pools;
  } catch {
    return [];
  }
}

export default async function IpPoolsPage() {
  const pools = await getPools();
  return <IpPoolsView pools={pools} />;
}
