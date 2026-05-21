import { proxySessionRequest } from "../_lib";

export async function POST(request: Request) {
  return proxySessionRequest(request, "/clients");
}
