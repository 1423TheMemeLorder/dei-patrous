import { proxyAdminRequest } from "../../_lib";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  const { invoiceId } = await params;
  return proxyAdminRequest(request, `/billing/invoices/${invoiceId}/actions`);
}
