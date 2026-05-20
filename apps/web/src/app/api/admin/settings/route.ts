import { proxyAdminRequest } from "../_lib";

export async function GET(request: Request) {
  return proxyAdminRequest(request, "/settings");
}

export async function PATCH(request: Request) {
  return proxyAdminRequest(request, "/settings");
}
