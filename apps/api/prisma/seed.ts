import { createHash, generateKeyPairSync, randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const now = new Date();
const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000);
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);
const futureDays = (d: number) => new Date(now.getTime() + d * 86_400_000);
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);
const DEFAULT_ADMIN_EMAIL = "ops@dei-patrous.local";
const DEFAULT_ADMIN_PASSWORD = "Admin!2026";
const DEFAULT_CUSTOMER_PASSWORD = "Client!2026";

function fakeHash(label: string) {
  return createHash("sha256").update(label).digest("hex");
}

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const digest = scryptSync(password, salt, 64).toString("base64url");
  return `scrypt:${salt}:${digest}`;
}

function generateWireGuardPublicKey() {
  const { publicKey } = generateKeyPairSync("x25519");
  const jwk = publicKey.export({ format: "jwk" }) as { x?: string };

  if (!jwk.x) {
    throw new Error("Failed to export node WireGuard public key.");
  }

  return Buffer.from(jwk.x, "base64url").toString("base64");
}

async function main() {
  // ── VPN Nodes ─────────────────────────────────────────────
  const nodes = [
    {
      id: "node_de_fra_01",
      city: "Frankfurt",
      countryCode: "DE",
      countryName: "Germany",
      hostname: "de-fra-01.vpn.internal",
      publicIp: "185.199.110.153",
      engine: "wireguard",
      agentVersion: "1.4.2",
      availableSlots: 155,
      connectedClients: 45,
      lastSeenAt: minsAgo(1),
    },
    {
      id: "node_us_nyc_01",
      city: "New York",
      countryCode: "US",
      countryName: "United States",
      hostname: "us-nyc-01.vpn.internal",
      publicIp: "104.21.45.12",
      engine: "wireguard",
      agentVersion: "1.4.2",
      availableSlots: 128,
      connectedClients: 72,
      lastSeenAt: minsAgo(2),
    },
    {
      id: "node_gb_lon_01",
      city: "London",
      countryCode: "GB",
      countryName: "United Kingdom",
      hostname: "gb-lon-01.vpn.internal",
      publicIp: "185.60.216.35",
      engine: "wireguard",
      agentVersion: "1.3.9",
      availableSlots: 162,
      connectedClients: 38,
      lastSeenAt: minsAgo(1),
    },
    {
      id: "node_jp_tyo_01",
      city: "Tokyo",
      countryCode: "JP",
      countryName: "Japan",
      hostname: "jp-tyo-01.vpn.internal",
      publicIp: "27.0.233.11",
      engine: "wireguard",
      agentVersion: "1.3.7",
      availableSlots: 188,
      connectedClients: 12,
      lastSeenAt: hoursAgo(2),
    },
    {
      id: "node_au_syd_01",
      city: "Sydney",
      countryCode: "AU",
      countryName: "Australia",
      hostname: "au-syd-01.vpn.internal",
      publicIp: "192.0.73.2",
      engine: "wireguard",
      agentVersion: "1.4.2",
      availableSlots: 171,
      connectedClients: 29,
      lastSeenAt: minsAgo(3),
    },
    {
      id: "node_fr_par_01",
      city: "Paris",
      countryCode: "FR",
      countryName: "France",
      hostname: "fr-par-01.vpn.internal",
      publicIp: "141.101.73.55",
      engine: "wireguard",
      agentVersion: "1.4.1",
      availableSlots: 149,
      connectedClients: 51,
      lastSeenAt: minsAgo(2),
    },
    {
      id: "node_ca_tor_01",
      city: "Toronto",
      countryCode: "CA",
      countryName: "Canada",
      hostname: "ca-tor-01.vpn.internal",
      publicIp: "23.227.38.32",
      engine: "wireguard",
      agentVersion: "1.3.9",
      availableSlots: 192,
      connectedClients: 8,
      lastSeenAt: hoursAgo(5),
    },
    {
      id: "node_sg_sin_01",
      city: "Singapore",
      countryCode: "SG",
      countryName: "Singapore",
      hostname: "sg-sin-01.vpn.internal",
      publicIp: "103.21.244.14",
      engine: "wireguard",
      agentVersion: "1.4.2",
      availableSlots: 167,
      connectedClients: 33,
      lastSeenAt: minsAgo(1),
    },
  ];

  for (const n of nodes) {
    const telemetry = {
      adminState:
        n.id === "node_ca_tor_01"
          ? "maintenance"
          : n.id === "node_jp_tyo_01"
            ? "draining"
            : "active",
      cpuLoadPct: Number(Math.min(96, 18 + n.connectedClients * 0.68).toFixed(1)),
      handshakeAgeSeconds: n.id === "node_ca_tor_01" ? 420 : 24 + n.connectedClients,
      latencyMs:
        n.id === "node_ca_tor_01"
          ? 184
          : n.id === "node_jp_tyo_01"
            ? 86
            : 18 + Math.round(n.connectedClients / 3),
      listenPort: 51820,
      memoryUsedPct: Number(Math.min(94, 26 + n.connectedClients * 0.54).toFixed(1)),
      packetLossPct: n.id === "node_ca_tor_01" ? 1.8 : n.id === "node_jp_tyo_01" ? 0.6 : 0.1,
      rxMbps: Number((5 + n.connectedClients * 0.42).toFixed(1)),
      txMbps: Number((2.5 + n.connectedClients * 0.24).toFixed(1)),
      wireguardPublicKey: generateWireGuardPublicKey(),
    };

    await prisma.vpnNode.upsert({
      where: { id: n.id },
      update: { ...n, ...telemetry, updatedAt: now },
      create: {
        ...n,
        ...telemetry,
        nodeTokenHash: fakeHash(n.id),
        enrolledAt: daysAgo(14),
        createdAt: daysAgo(14),
        updatedAt: now,
      },
    });
  }
  console.log(`Seeded ${nodes.length} VPN nodes`);

  // ── Clients ───────────────────────────────────────────────
  const clients = [
    {
      name: "Alice Cooper",
      email: "alice@acme.com",
      plan: "enterprise",
      status: "active",
      region: "Frankfurt",
      devices: 12,
      joinedAt: daysAgo(120),
    },
    {
      name: "Bob Smith",
      email: "bob@techcorp.io",
      plan: "pro",
      status: "active",
      region: "London",
      devices: 3,
      joinedAt: daysAgo(90),
    },
    {
      name: "Carol White",
      email: "carol@example.com",
      plan: "free",
      status: "active",
      region: "New York",
      devices: 1,
      joinedAt: daysAgo(45),
    },
    {
      name: "Dave Brown",
      email: "dave@startup.io",
      plan: "pro",
      status: "suspended",
      region: "Toronto",
      devices: 2,
      joinedAt: daysAgo(200),
    },
    {
      name: "Eve Martin",
      email: "eve@agency.com",
      plan: "enterprise",
      status: "active",
      region: "Singapore",
      devices: 8,
      joinedAt: daysAgo(300),
    },
    {
      name: "Frank Lee",
      email: "frank@freelance.dev",
      plan: "free",
      status: "pending",
      region: "Sydney",
      devices: 1,
      joinedAt: daysAgo(2),
    },
    {
      name: "Grace Kim",
      email: "grace@designco.io",
      plan: "pro",
      status: "active",
      region: "Paris",
      devices: 4,
      joinedAt: daysAgo(60),
    },
    {
      name: "Hank Davis",
      email: "hank@logistics.net",
      plan: "enterprise",
      status: "active",
      region: "Frankfurt",
      devices: 15,
      joinedAt: daysAgo(400),
    },
    {
      name: "Isla Chen",
      email: "isla@media.io",
      plan: "pro",
      status: "active",
      region: "Tokyo",
      devices: 2,
      joinedAt: daysAgo(30),
    },
    {
      name: "Jack Turner",
      email: "jack@ecommerce.com",
      plan: "free",
      status: "suspended",
      region: "London",
      devices: 1,
      joinedAt: daysAgo(150),
    },
    {
      name: "Karen Wang",
      email: "karen@finance.co",
      plan: "enterprise",
      status: "active",
      region: "New York",
      devices: 9,
      joinedAt: daysAgo(500),
    },
    {
      name: "Liam O'Brien",
      email: "liam@saas.io",
      plan: "pro",
      status: "active",
      region: "Frankfurt",
      devices: 5,
      joinedAt: daysAgo(75),
    },
    {
      name: "Mia Scott",
      email: "mia@gaming.net",
      plan: "free",
      status: "active",
      region: "Singapore",
      devices: 1,
      joinedAt: daysAgo(10),
    },
    {
      name: "Noah Hall",
      email: "noah@consult.io",
      plan: "pro",
      status: "pending",
      region: "Toronto",
      devices: 3,
      joinedAt: daysAgo(5),
    },
    {
      name: "Olivia James",
      email: "olivia@health.io",
      plan: "enterprise",
      status: "active",
      region: "London",
      devices: 7,
      joinedAt: daysAgo(180),
    },
  ];

  for (const c of clients) {
    const paidClient = c.plan !== "free";
    const accessEndsAt = !paidClient
      ? null
      : c.status === "active"
        ? futureDays(21)
        : c.status === "suspended"
          ? daysAgo(2)
          : null;
    const lastPaidAt = paidClient && c.status === "active" ? daysAgo(9) : null;

    await prisma.client.upsert({
      where: { email: c.email },
      update: { ...c, accessEndsAt, lastInvoiceBtcpayId: null, lastPaidAt, updatedAt: now },
      create: {
        ...c,
        accessEndsAt,
        createdAt: c.joinedAt,
        lastInvoiceBtcpayId: null,
        lastPaidAt,
        updatedAt: now,
      },
    });
  }
  console.log(`Seeded ${clients.length} clients`);

  // ── Activity Events ───────────────────────────────────────
  // Clear old seed events to avoid duplicates on re-run
  await prisma.activityEvent.deleteMany({ where: { message: { startsWith: "[seed]" } } });

  const events = [
    {
      type: "heartbeat",
      severity: "info",
      message: "[seed] Node heartbeat received",
      nodeLabel: "de-fra-01",
      clientEmail: null,
      sourceIp: "185.199.110.153",
      createdAt: minsAgo(1),
    },
    {
      type: "heartbeat",
      severity: "info",
      message: "[seed] Node heartbeat received",
      nodeLabel: "us-nyc-01",
      clientEmail: null,
      sourceIp: "104.21.45.12",
      createdAt: minsAgo(2),
    },
    {
      type: "connection",
      severity: "info",
      message: "[seed] Client connected to VPN",
      nodeLabel: "gb-lon-01",
      clientEmail: "alice@acme.com",
      sourceIp: "82.45.12.7",
      createdAt: minsAgo(3),
    },
    {
      type: "enrollment",
      severity: "info",
      message: "[seed] New node enrolled successfully",
      nodeLabel: "sg-sin-01",
      clientEmail: null,
      sourceIp: "103.21.244.14",
      createdAt: minsAgo(8),
    },
    {
      type: "disconnect",
      severity: "info",
      message: "[seed] Client session ended cleanly",
      nodeLabel: "fr-par-01",
      clientEmail: "grace@designco.io",
      sourceIp: "78.33.14.2",
      createdAt: minsAgo(12),
    },
    {
      type: "heartbeat",
      severity: "warn",
      message: "[seed] Heartbeat latency elevated",
      nodeLabel: "jp-tyo-01",
      clientEmail: null,
      sourceIp: "27.0.233.11",
      createdAt: minsAgo(15),
    },
    {
      type: "connection",
      severity: "info",
      message: "[seed] Client connected to VPN",
      nodeLabel: "us-nyc-01",
      clientEmail: "karen@finance.co",
      sourceIp: "198.51.100.4",
      createdAt: minsAgo(18),
    },
    {
      type: "admin",
      severity: "info",
      message: "[seed] Enrollment token issued",
      nodeLabel: null,
      clientEmail: null,
      sourceIp: "10.0.0.1",
      createdAt: minsAgo(25),
    },
    {
      type: "heartbeat",
      severity: "error",
      message: "[seed] Node missed heartbeat window",
      nodeLabel: "ca-tor-01",
      clientEmail: null,
      sourceIp: "23.227.38.32",
      createdAt: minsAgo(30),
    },
    {
      type: "disconnect",
      severity: "info",
      message: "[seed] Client session ended cleanly",
      nodeLabel: "sg-sin-01",
      clientEmail: "mia@gaming.net",
      sourceIp: "202.57.0.8",
      createdAt: minsAgo(35),
    },
    {
      type: "connection",
      severity: "info",
      message: "[seed] Client connected to VPN",
      nodeLabel: "de-fra-01",
      clientEmail: "hank@logistics.net",
      sourceIp: "80.187.33.9",
      createdAt: minsAgo(40),
    },
    {
      type: "admin",
      severity: "warn",
      message: "[seed] Client plan downgraded",
      nodeLabel: null,
      clientEmail: "dave@startup.io",
      sourceIp: "10.0.0.1",
      createdAt: hoursAgo(1),
    },
    {
      type: "enrollment",
      severity: "warn",
      message: "[seed] Enrollment token expired unused",
      nodeLabel: null,
      clientEmail: null,
      sourceIp: null,
      createdAt: hoursAgo(1),
    },
    {
      type: "heartbeat",
      severity: "info",
      message: "[seed] Node heartbeat received",
      nodeLabel: "au-syd-01",
      clientEmail: null,
      sourceIp: "192.0.73.2",
      createdAt: hoursAgo(1),
    },
    {
      type: "connection",
      severity: "info",
      message: "[seed] Client connected to VPN",
      nodeLabel: "gb-lon-01",
      clientEmail: "olivia@health.io",
      sourceIp: "79.98.22.41",
      createdAt: hoursAgo(2),
    },
    {
      type: "disconnect",
      severity: "warn",
      message: "[seed] Client disconnected unexpectedly",
      nodeLabel: "jp-tyo-01",
      clientEmail: "isla@media.io",
      sourceIp: "203.0.113.7",
      createdAt: hoursAgo(2),
    },
    {
      type: "admin",
      severity: "error",
      message: "[seed] Failed login attempt detected",
      nodeLabel: null,
      clientEmail: "jack@ecommerce.com",
      sourceIp: "45.227.18.3",
      createdAt: hoursAgo(3),
    },
    {
      type: "heartbeat",
      severity: "info",
      message: "[seed] Node heartbeat received",
      nodeLabel: "fr-par-01",
      clientEmail: null,
      sourceIp: "141.101.73.55",
      createdAt: hoursAgo(3),
    },
    {
      type: "connection",
      severity: "info",
      message: "[seed] Client connected to VPN",
      nodeLabel: "de-fra-01",
      clientEmail: "liam@saas.io",
      sourceIp: "77.56.1.99",
      createdAt: hoursAgo(4),
    },
    {
      type: "enrollment",
      severity: "info",
      message: "[seed] New node enrolled successfully",
      nodeLabel: "ca-tor-01",
      clientEmail: null,
      sourceIp: "23.227.38.32",
      createdAt: hoursAgo(5),
    },
    {
      type: "heartbeat",
      severity: "error",
      message: "[seed] Node offline — missed 3 heartbeats",
      nodeLabel: "ca-tor-01",
      clientEmail: null,
      sourceIp: "23.227.38.32",
      createdAt: hoursAgo(5),
    },
    {
      type: "admin",
      severity: "info",
      message: "[seed] New client account created",
      nodeLabel: null,
      clientEmail: "frank@freelance.dev",
      sourceIp: "10.0.0.1",
      createdAt: hoursAgo(6),
    },
    {
      type: "disconnect",
      severity: "info",
      message: "[seed] Client session ended cleanly",
      nodeLabel: "us-nyc-01",
      clientEmail: "bob@techcorp.io",
      sourceIp: "81.2.194.5",
      createdAt: hoursAgo(7),
    },
    {
      type: "connection",
      severity: "info",
      message: "[seed] Client connected to VPN",
      nodeLabel: "au-syd-01",
      clientEmail: "carol@example.com",
      sourceIp: "1.128.0.5",
      createdAt: hoursAgo(8),
    },
    {
      type: "heartbeat",
      severity: "warn",
      message: "[seed] High CPU usage on node",
      nodeLabel: "us-nyc-01",
      clientEmail: null,
      sourceIp: "104.21.45.12",
      createdAt: hoursAgo(10),
    },
    {
      type: "admin",
      severity: "info",
      message: "[seed] IP pool expanded",
      nodeLabel: null,
      clientEmail: null,
      sourceIp: "10.0.0.1",
      createdAt: hoursAgo(12),
    },
    {
      type: "connection",
      severity: "info",
      message: "[seed] Client connected to VPN",
      nodeLabel: "sg-sin-01",
      clientEmail: "eve@agency.com",
      sourceIp: "115.164.83.7",
      createdAt: hoursAgo(14),
    },
    {
      type: "enrollment",
      severity: "info",
      message: "[seed] New node enrolled successfully",
      nodeLabel: "gb-lon-01",
      clientEmail: null,
      sourceIp: "185.60.216.35",
      createdAt: daysAgo(1),
    },
    {
      type: "admin",
      severity: "warn",
      message: "[seed] Client account suspended",
      nodeLabel: null,
      clientEmail: "dave@startup.io",
      sourceIp: "10.0.0.1",
      createdAt: daysAgo(2),
    },
    {
      type: "enrollment",
      severity: "info",
      message: "[seed] Enrollment token issued",
      nodeLabel: null,
      clientEmail: null,
      sourceIp: "10.0.0.1",
      createdAt: daysAgo(3),
    },
  ];

  await prisma.activityEvent.createMany({ data: events });
  console.log(`Seeded ${events.length} activity events`);

  // ── IP Pools ──────────────────────────────────────────────
  const pools = [
    {
      name: "DE-Frankfurt-Pool-1",
      cidr: "10.8.0.0/24",
      gateway: "10.8.0.1",
      countryCode: "DE",
      region: "Frankfurt",
      status: "active",
      assignedIps: 192,
      totalIps: 254,
    },
    {
      name: "DE-Frankfurt-Pool-2",
      cidr: "10.8.1.0/24",
      gateway: "10.8.1.1",
      countryCode: "DE",
      region: "Frankfurt",
      status: "reserved",
      assignedIps: 0,
      totalIps: 254,
    },
    {
      name: "US-New-York-Pool-1",
      cidr: "10.9.0.0/24",
      gateway: "10.9.0.1",
      countryCode: "US",
      region: "New York",
      status: "active",
      assignedIps: 245,
      totalIps: 254,
    },
    {
      name: "US-New-York-Pool-2",
      cidr: "10.9.1.0/24",
      gateway: "10.9.1.1",
      countryCode: "US",
      region: "New York",
      status: "exhausted",
      assignedIps: 254,
      totalIps: 254,
    },
    {
      name: "GB-London-Pool-1",
      cidr: "10.10.0.0/24",
      gateway: "10.10.0.1",
      countryCode: "GB",
      region: "London",
      status: "active",
      assignedIps: 87,
      totalIps: 254,
    },
    {
      name: "JP-Tokyo-Pool-1",
      cidr: "10.11.0.0/24",
      gateway: "10.11.0.1",
      countryCode: "JP",
      region: "Tokyo",
      status: "active",
      assignedIps: 23,
      totalIps: 254,
    },
    {
      name: "AU-Sydney-Pool-1",
      cidr: "10.12.0.0/24",
      gateway: "10.12.0.1",
      countryCode: "AU",
      region: "Sydney",
      status: "active",
      assignedIps: 54,
      totalIps: 254,
    },
    {
      name: "FR-Paris-Pool-1",
      cidr: "10.13.0.0/24",
      gateway: "10.13.0.1",
      countryCode: "FR",
      region: "Paris",
      status: "active",
      assignedIps: 134,
      totalIps: 254,
    },
    {
      name: "CA-Toronto-Pool-1",
      cidr: "10.14.0.0/24",
      gateway: "10.14.0.1",
      countryCode: "CA",
      region: "Toronto",
      status: "reserved",
      assignedIps: 0,
      totalIps: 254,
    },
    {
      name: "SG-Singapore-Pool-1",
      cidr: "10.15.0.0/24",
      gateway: "10.15.0.1",
      countryCode: "SG",
      region: "Singapore",
      status: "active",
      assignedIps: 78,
      totalIps: 254,
    },
  ];

  for (const p of pools) {
    await prisma.ipPool.upsert({
      where: { id: `pool_${p.name.toLowerCase().replace(/-/g, "_")}` },
      update: { ...p, updatedAt: now },
      create: {
        id: `pool_${p.name.toLowerCase().replace(/-/g, "_")}`,
        ...p,
        createdAt: daysAgo(30),
        updatedAt: now,
      },
    });
  }
  console.log(`Seeded ${pools.length} IP pools`);

  // ── Invoices ──────────────────────────────────────────────
  await prisma.invoice.deleteMany({ where: { btcpayId: { startsWith: "SEED_" } } });

  const invoices = [
    {
      btcpayId: "SEED_INV001",
      clientEmail: "hank@logistics.net",
      amountSats: BigInt(412_000),
      amountUsd: 249.0,
      currency: "BTC",
      plan: "enterprise",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(90),
      expiresAt: daysAgo(89),
      createdAt: daysAgo(91),
    },
    {
      btcpayId: "SEED_INV002",
      clientEmail: "alice@acme.com",
      amountSats: BigInt(412_000),
      amountUsd: 249.0,
      currency: "BTC",
      plan: "enterprise",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(60),
      expiresAt: daysAgo(59),
      createdAt: daysAgo(61),
    },
    {
      btcpayId: "SEED_INV003",
      clientEmail: "karen@finance.co",
      amountSats: BigInt(412_000),
      amountUsd: 249.0,
      currency: "BTC",
      plan: "enterprise",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(55),
      expiresAt: daysAgo(54),
      createdAt: daysAgo(56),
    },
    {
      btcpayId: "SEED_INV004",
      clientEmail: "eve@agency.com",
      amountSats: BigInt(412_000),
      amountUsd: 249.0,
      currency: "BTC",
      plan: "enterprise",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(40),
      expiresAt: daysAgo(39),
      createdAt: daysAgo(41),
    },
    {
      btcpayId: "SEED_INV005",
      clientEmail: "bob@techcorp.io",
      amountSats: BigInt(124_000),
      amountUsd: 75.0,
      currency: "BTC",
      plan: "pro",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(30),
      expiresAt: daysAgo(29),
      createdAt: daysAgo(31),
    },
    {
      btcpayId: "SEED_INV006",
      clientEmail: "grace@designco.io",
      amountSats: BigInt(124_000),
      amountUsd: 75.0,
      currency: "BTC",
      plan: "pro",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(20),
      expiresAt: daysAgo(19),
      createdAt: daysAgo(21),
    },
    {
      btcpayId: "SEED_INV007",
      clientEmail: "liam@saas.io",
      amountSats: BigInt(124_000),
      amountUsd: 75.0,
      currency: "BTC",
      plan: "pro",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(10),
      expiresAt: daysAgo(9),
      createdAt: daysAgo(11),
    },
    {
      btcpayId: "SEED_INV008",
      clientEmail: "isla@media.io",
      amountSats: BigInt(124_000),
      amountUsd: 75.0,
      currency: "BTC",
      plan: "pro",
      status: "settled",
      confirmations: 3,
      settledAt: daysAgo(5),
      expiresAt: daysAgo(4),
      createdAt: daysAgo(6),
    },
    {
      btcpayId: "SEED_INV009",
      clientEmail: "dave@startup.io",
      amountSats: BigInt(124_000),
      amountUsd: 75.0,
      currency: "BTC",
      plan: "pro",
      status: "expired",
      confirmations: 0,
      settledAt: null,
      expiresAt: daysAgo(195),
      createdAt: daysAgo(196),
    },
    {
      btcpayId: "SEED_INV010",
      clientEmail: "olivia@health.io",
      amountSats: BigInt(412_000),
      amountUsd: 249.0,
      currency: "BTC",
      plan: "enterprise",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(3),
      expiresAt: daysAgo(2),
      createdAt: daysAgo(4),
    },
    {
      btcpayId: "SEED_INV011",
      clientEmail: "alice@acme.com",
      amountSats: BigInt(412_000),
      amountUsd: 249.0,
      currency: "BTC",
      plan: "enterprise",
      status: "settled",
      confirmations: 6,
      settledAt: daysAgo(1),
      expiresAt: daysAgo(0),
      createdAt: daysAgo(2),
    },
    {
      btcpayId: "SEED_INV012",
      clientEmail: "noah@consult.io",
      amountSats: BigInt(124_000),
      amountUsd: 75.0,
      currency: "BTC",
      plan: "pro",
      status: "pending",
      confirmations: 1,
      settledAt: null,
      expiresAt: new Date(now.getTime() + 3_600_000),
      createdAt: hoursAgo(2),
    },
    {
      btcpayId: "SEED_INV013",
      clientEmail: "karen@finance.co",
      amountSats: BigInt(412_000),
      amountUsd: 249.0,
      currency: "BTC",
      plan: "enterprise",
      status: "pending",
      confirmations: 0,
      settledAt: null,
      expiresAt: new Date(now.getTime() + 7_200_000),
      createdAt: hoursAgo(1),
    },
    {
      btcpayId: "SEED_INV014",
      clientEmail: "frank@freelance.dev",
      amountSats: BigInt(0),
      amountUsd: 0.0,
      currency: "BTC",
      plan: "free",
      status: "new",
      confirmations: 0,
      settledAt: null,
      expiresAt: new Date(now.getTime() + 86_400_000),
      createdAt: minsAgo(30),
    },
    {
      btcpayId: "SEED_INV015",
      clientEmail: "mia@gaming.net",
      amountSats: BigInt(0),
      amountUsd: 0.0,
      currency: "BTC",
      plan: "free",
      status: "new",
      confirmations: 0,
      settledAt: null,
      expiresAt: new Date(now.getTime() + 86_400_000),
      createdAt: minsAgo(10),
    },
  ];

  for (const inv of invoices) {
    await prisma.invoice.upsert({
      where: { btcpayId: inv.btcpayId },
      update: {
        ...inv,
        provisionedAt: inv.status === "settled" ? (inv.settledAt ?? now) : null,
        updatedAt: now,
      },
      create: {
        ...inv,
        provisionedAt: inv.status === "settled" ? (inv.settledAt ?? now) : null,
        updatedAt: now,
      },
    });

    if (inv.status === "settled") {
      await prisma.client.updateMany({
        where: { email: inv.clientEmail },
        data: {
          accessEndsAt: addDays(inv.settledAt ?? now, 30),
          lastInvoiceBtcpayId: inv.btcpayId,
          lastPaidAt: inv.settledAt ?? now,
          plan: inv.plan,
          status: "active",
          updatedAt: now,
        },
      });
    }
  }
  console.log(`Seeded ${invoices.length} invoices`);

  // ── Accounts ──────────────────────────────────────────────
  const seededClients = await prisma.client.findMany({
    orderBy: { email: "asc" },
  });

  await prisma.account.upsert({
    where: { email: DEFAULT_ADMIN_EMAIL },
    update: {
      name: "Operations",
      passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      role: "admin",
      updatedAt: now,
    },
    create: {
      email: DEFAULT_ADMIN_EMAIL,
      name: "Operations",
      passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      role: "admin",
    },
  });

  for (const client of seededClients) {
    await prisma.account.upsert({
      where: { email: client.email },
      update: {
        clientId: client.id,
        name: client.name,
        passwordHash: hashPassword(DEFAULT_CUSTOMER_PASSWORD),
        role: "customer",
        updatedAt: now,
      },
      create: {
        clientId: client.id,
        email: client.email,
        name: client.name,
        passwordHash: hashPassword(DEFAULT_CUSTOMER_PASSWORD),
        role: "customer",
      },
    });
  }
  console.log(`Seeded ${seededClients.length + 1} accounts`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
