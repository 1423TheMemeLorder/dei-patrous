import { proxyAdminRequest } from "../../_lib";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ clientId: string }> },
) {
  const { clientId } = await params;
  return proxyAdminRequest(request, `/clients/${clientId}/actions`);
}
