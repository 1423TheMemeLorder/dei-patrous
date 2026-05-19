import { redirect } from "next/navigation";

export default async function IpPoolsPage() {
  redirect("/dashboard/vpn-nodes");
}
