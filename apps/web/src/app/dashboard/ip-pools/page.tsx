import type { Metadata } from "next";
import { apiFetchJson } from "../../_lib/auth";
import IpPoolsView from "./IpPoolsView";

export const metadata: Metadata = {
  title: "Address Pools",
};

type Pool = {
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

export default async function IpPoolsPage() {
  const data = await apiFetchJson<{ pools: Pool[] }>("/ip-pools", { pools: [] });
  return <IpPoolsView pools={data.pools} />;
}
