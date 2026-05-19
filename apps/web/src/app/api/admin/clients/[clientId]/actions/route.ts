import { proxySessionRequest } from "../../../_lib";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ clientId: string }> },
) {
  const { clientId } = await params;
  return proxySessionRequest(request, `/clients/${clientId}/actions`);
}
