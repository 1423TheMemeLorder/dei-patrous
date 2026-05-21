import { proxySessionRequest } from "../admin/_lib";

export async function PATCH(request: Request) {
  return proxySessionRequest(request, "/auth/account");
}
