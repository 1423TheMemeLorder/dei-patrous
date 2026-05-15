import { proxySessionRequest } from "../../../admin/_lib";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ deviceId: string }> },
) {
  const { deviceId } = await params;
  return proxySessionRequest(request, `/clients/me/devices/${deviceId}/actions`);
}
