import { apiFetchJson } from "../../_lib/auth";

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
  const payload = await apiFetchJson<{ pools: IpPool[] }>("/ip-pools", { pools: [] });
  return payload.pools;
}

export default async function IpPoolsPage() {
  const pools = await getPools();
  return <IpPoolsView pools={pools} />;
}
