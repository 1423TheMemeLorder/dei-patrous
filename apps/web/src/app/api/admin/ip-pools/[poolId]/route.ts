import { proxyAdminRequest } from "../../_lib";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ poolId: string }> },
) {
  const { poolId } = await params;
  return proxyAdminRequest(request, `/ip-pools/${poolId}/actions`);
}