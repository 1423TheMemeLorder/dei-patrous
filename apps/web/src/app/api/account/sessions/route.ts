import { proxySessionRequest } from "../../admin/_lib";

export async function POST(request: Request) {
  return proxySessionRequest(request, "/auth/account/sessions/revoke-others");
}
