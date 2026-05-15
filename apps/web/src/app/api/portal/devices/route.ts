import { proxySessionRequest } from "../../admin/_lib";

export async function POST(request: Request) {
  return proxySessionRequest(request, "/clients/me/devices/issue");
}
