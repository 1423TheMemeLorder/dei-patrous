import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "../../../../../_lib/auth";

const execFileAsync = promisify(execFile);

type NodeRecord = {
  id: string;
  publicIp: string;
};

function parseLatency(output: string) {
  const match =
    output.match(/time[=<]\s*(\d+(?:\.\d+)?)\s*ms/i) ?? output.match(/Average = (\d+)ms/i);
  return match?.[1] ? Number(match[1]) : null;
}

export async function POST(_request: Request, { params }: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = await params;
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }

  const nodeResponse = await fetch(`${apiBaseUrl}/vpn/nodes`, {
    cache: "no-store",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!nodeResponse.ok) {
    return Response.json({ error: "Unable to load nodes." }, { status: nodeResponse.status });
  }

  const payload = (await nodeResponse.json()) as { nodes: NodeRecord[] };
  const node = payload.nodes.find((entry) => entry.id === nodeId);

  if (!node) {
    return Response.json({ error: "Node not found." }, { status: 404 });
  }

  const isWindows = process.platform === "win32";
  const command = "ping";
  const args = isWindows
    ? ["-n", "1", "-w", "1500", node.publicIp]
    : ["-c", "1", "-W", "2", node.publicIp];

  try {
    const { stdout } = await execFileAsync(command, args, { timeout: 3000 });
    return Response.json({
      latencyMs: parseLatency(stdout),
      nodeId,
      online: true,
      publicIp: node.publicIp,
    });
  } catch (error) {
    const output = error instanceof Error ? error.message : "";
    return Response.json({
      latencyMs: parseLatency(output),
      nodeId,
      online: false,
      publicIp: node.publicIp,
    });
  }
}
