import { createHash, randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import { cpus, freemem, hostname, loadavg, totalmem } from "node:os";
import { dirname } from "node:path";
import { setInterval } from "node:timers";

import { z } from "zod";

const envSchema = z.object({
  AGENT_AVAILABLE_SLOTS: z.coerce.number().int().nonnegative().default(200),
  AGENT_CITY: z.string().min(2),
  AGENT_CONNECTED_CLIENTS: z.coerce.number().int().nonnegative().default(0),
  AGENT_CREDENTIALS_FILE: z.string().default("/var/lib/dei-patrous-node-agent/credentials.json"),
  AGENT_COUNTRY_CODE: z.string().trim().toUpperCase().length(2),
  AGENT_COUNTRY_NAME: z.string().min(2),
  AGENT_ENROLLMENT_TOKEN: z.string().min(20).optional(),
  AGENT_ENGINE: z.enum(["wireguard"]).default("wireguard"),
  AGENT_ENGINE_VERSION: z.string().default("wireguard-tools"),
  AGENT_HEARTBEAT_SECONDS: z.coerce.number().int().positive().default(30),
  AGENT_HOSTNAME: z.string().default(hostname()),
  AGENT_MACHINE_SECRET_FILE: z.string().default("/var/lib/dei-patrous-node-agent/machine-secret"),
  AGENT_LISTEN_PORT: z.coerce.number().int().positive().max(65535).default(51820),
  AGENT_PUBLIC_IP: z.string().ip(),
  AGENT_STATE_DIR: z.string().default("/var/lib/dei-patrous-node-agent"),
  AGENT_TELEMETRY_HANDSHAKE_AGE_SECONDS: z.coerce.number().int().nonnegative().optional(),
  AGENT_TELEMETRY_LATENCY_MS: z.coerce.number().int().nonnegative().optional(),
  AGENT_TELEMETRY_PACKET_LOSS_PCT: z.coerce.number().min(0).max(100).optional(),
  AGENT_TELEMETRY_RX_MBPS: z.coerce.number().nonnegative().optional(),
  AGENT_TELEMETRY_TX_MBPS: z.coerce.number().nonnegative().optional(),
  AGENT_WIREGUARD_PUBLIC_KEY: z.string().min(32).optional(),
  CONTROL_PLANE_URL: z.string().url(),
});

const env = envSchema.parse(process.env);

type RegistrationResponse = {
  heartbeatIntervalSeconds: number;
  node: {
    id: string;
    nodeToken: string;
  };
};

type NodeCredentials = {
  nodeId: string;
  nodeToken: string;
};

type HeartbeatSnapshot = {
  availableSlots: number;
  connectedClients: number;
  cpuLoadPct: number;
  handshakeAgeSeconds?: number | undefined;
  latencyMs?: number | undefined;
  memoryUsedPct: number;
  packetLossPct?: number | undefined;
  rxMbps?: number | undefined;
  txMbps?: number | undefined;
};

function round(value: number) {
  return Number(value.toFixed(1));
}

async function postJson<TResponse>(path: string, body: Record<string, unknown>) {
  const response = await fetch(new URL(path, env.CONTROL_PLANE_URL), {
    body: JSON.stringify(body),
    headers: {
      "content-type": "application/json",
    },
    method: "POST",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Request failed (${response.status}): ${errorText}`);
  }

  return (await response.json()) as TResponse;
}

async function ensurePrivateDirectory(path: string) {
  await mkdir(path, { recursive: true });
}

async function writePrivateFile(path: string, content: string) {
  await ensurePrivateDirectory(dirname(path));
  await writeFile(path, content, { encoding: "utf8", mode: 0o600 });
  await chmod(path, 0o600);
}

async function ensureMachineFingerprint() {
  await ensurePrivateDirectory(env.AGENT_STATE_DIR);

  let machineSecret: string;

  try {
    machineSecret = (await readFile(env.AGENT_MACHINE_SECRET_FILE, "utf8")).trim();
  } catch {
    machineSecret = randomBytes(32).toString("hex");
    await writePrivateFile(env.AGENT_MACHINE_SECRET_FILE, `${machineSecret}\n`);
  }

  await chmod(env.AGENT_MACHINE_SECRET_FILE, 0o600);

  return createHash("sha256")
    .update(`${machineSecret}:${env.AGENT_HOSTNAME}:${env.AGENT_PUBLIC_IP}`)
    .digest("hex");
}

async function loadNodeCredentials() {
  try {
    const payload = await readFile(env.AGENT_CREDENTIALS_FILE, "utf8");
    const parsed = z
      .object({
        nodeId: z.string().min(1),
        nodeToken: z.string().min(20),
      })
      .parse(JSON.parse(payload));

    await chmod(env.AGENT_CREDENTIALS_FILE, 0o600);

    return parsed satisfies NodeCredentials;
  } catch {
    return null;
  }
}

async function saveNodeCredentials(credentials: NodeCredentials) {
  await writePrivateFile(env.AGENT_CREDENTIALS_FILE, `${JSON.stringify(credentials, null, 2)}\n`);
}

function collectHeartbeatSnapshot(): HeartbeatSnapshot {
  const cpuCount = Math.max(1, cpus().length);
  const oneMinuteLoad = loadavg()[0] ?? 0;
  const cpuLoadPct = round(Math.min(100, (oneMinuteLoad / cpuCount) * 100));
  const memoryUsedPct = round((1 - freemem() / totalmem()) * 100);

  return {
    availableSlots: env.AGENT_AVAILABLE_SLOTS,
    connectedClients: env.AGENT_CONNECTED_CLIENTS,
    cpuLoadPct,
    handshakeAgeSeconds: env.AGENT_TELEMETRY_HANDSHAKE_AGE_SECONDS,
    latencyMs: env.AGENT_TELEMETRY_LATENCY_MS,
    memoryUsedPct,
    packetLossPct: env.AGENT_TELEMETRY_PACKET_LOSS_PCT,
    rxMbps: env.AGENT_TELEMETRY_RX_MBPS,
    txMbps: env.AGENT_TELEMETRY_TX_MBPS,
  };
}

async function main() {
  let credentials = await loadNodeCredentials();
  let heartbeatSeconds = env.AGENT_HEARTBEAT_SECONDS;

  if (!credentials) {
    if (!env.AGENT_ENROLLMENT_TOKEN) {
      throw new Error("Missing AGENT_ENROLLMENT_TOKEN for first-time enrollment.");
    }

    const machineFingerprint = await ensureMachineFingerprint();
    const registration = await postJson<RegistrationResponse>("/vpn/agents/register", {
      availableSlots: env.AGENT_AVAILABLE_SLOTS,
      city: env.AGENT_CITY,
      countryCode: env.AGENT_COUNTRY_CODE,
      countryName: env.AGENT_COUNTRY_NAME,
      engine: env.AGENT_ENGINE,
      engineVersion: env.AGENT_ENGINE_VERSION,
      enrollmentToken: env.AGENT_ENROLLMENT_TOKEN,
      hostname: env.AGENT_HOSTNAME,
      listenPort: env.AGENT_LISTEN_PORT,
      machineFingerprint,
      publicIp: env.AGENT_PUBLIC_IP,
      wireguardPublicKey: env.AGENT_WIREGUARD_PUBLIC_KEY,
    });

    credentials = {
      nodeId: registration.node.id,
      nodeToken: registration.node.nodeToken,
    };
    heartbeatSeconds = Math.max(env.AGENT_HEARTBEAT_SECONDS, registration.heartbeatIntervalSeconds);

    await saveNodeCredentials(credentials);

    console.log(`node enrolled: ${registration.node.id}`);
  }

  if (!credentials) {
    throw new Error("Node credentials were not initialized.");
  }

  const sendHeartbeat = async () => {
    const snapshot = collectHeartbeatSnapshot();

    await postJson("/vpn/agents/heartbeat", {
      ...snapshot,
      nodeId: credentials.nodeId,
      nodeToken: credentials.nodeToken,
      publicIp: env.AGENT_PUBLIC_IP,
    });

    console.log(`heartbeat sent for ${credentials.nodeId}`);
  };

  await sendHeartbeat();

  setInterval(() => {
    void sendHeartbeat();
  }, heartbeatSeconds * 1000);
}

void main().catch((error) => {
  console.error("node agent failed", error);
  process.exit(1);
});
