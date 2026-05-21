import { proxyAdminRequest } from "../../_lib";

export async function POST(request: Request, { params }: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = await params;
  return proxyAdminRequest(request, `/vpn/nodes/${nodeId}/actions`);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = await params;
  return proxyAdminRequest(request, `/vpn/nodes/${nodeId}`);
}
