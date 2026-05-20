import { proxyAdminRequest } from "../../_lib";

export async function POST(request: Request) {
  return proxyAdminRequest(request, "/settings/sessions/revoke-customers");
}
