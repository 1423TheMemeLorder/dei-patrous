# Dei Patrous VPN Platform

This repository starts the control plane for a VPN provider: customer sign-in, subscription tracking, Bitcoin payment integration, VPN inventory management, and an operations dashboard.

## Technology choice

- Next.js with TypeScript for the dashboard and customer portal
- Fastify with TypeScript for the control-plane API
- PostgreSQL for customers, subscriptions, invoices, and assigned IP inventory
- Redis for sessions, queues, and rate limiting
- BTCPay Server integration for Bitcoin payments
- Biome plus strict TypeScript for consistent code standards

This split keeps the web experience fast while leaving the API free to grow into billing, node orchestration, and provisioning workflows.

## Workspace layout

- `apps/web`: customer and admin dashboard
- `apps/api`: authentication, billing, client, and VPN management API
- `apps/node-agent`: lightweight server agent that enrolls country nodes into the control plane
- `docker-compose.yml`: local Postgres and Redis services

## Docker testing

The repository can now be tested end-to-end with Docker Compose:

- `postgres` and `redis` run with healthchecks and persistent volumes
- `api` applies the Prisma schema on startup before serving traffic
- `api` runs the Fastify control plane on port `4000`
- `web` runs the Next.js dashboard on port `3000`

Start the stack with:

```bash
docker compose up --build --remove-orphans
```

Then open `http://localhost:3000` for the dashboard and `http://localhost:4000/health` for the API health endpoint.

If you want to override local defaults, create a `.env` file with values such as `POSTGRES_PASSWORD`, `JWT_SECRET`, `API_PORT`, and `WEB_PORT`.

## Production foundation

- PostgreSQL is the source of truth for node inventory and one-time enrollment tokens.
- Prisma schema and an initial migration live under `apps/api/prisma`.
- The node agent persists its node token and local machine secret with `0600` file permissions so restarts do not re-enroll the server.
- The bootstrap installer downloads a bundled node-agent build, installs WireGuard, creates a dedicated system user, writes a locked-down systemd service, and starts the node automatically.
- The dashboard exposes a one-click bootstrap download form for each new country node.

## Node model

Treat each country server as a node.

- Install the VPN engine on the server. Start with WireGuard.
- Install the Dei Patrous node agent on that same server.
- Create a one-time enrollment token from the API or dashboard.
- Start the node agent with the token and region metadata.
- The control plane stores only the token hash, registers the node, and issues a long-lived node token for heartbeats.

This keeps the operator experience simple: a server becomes a node by running the agent, and the dashboard can assign customers to that node by country.

### Current enrollment endpoints

- `POST /vpn/enrollment-tokens`: create a one-time enrollment token for a country node
- `GET /vpn/enrollment-tokens`: list issued tokens without exposing raw secrets
- `POST /vpn/agents/register`: exchange the enrollment token for a registered node and node token
- `POST /vpn/agents/heartbeat`: keep node health and capacity fresh in the dashboard
- `POST /vpn/installers/script`: mint a fresh enrollment token and return a downloadable bootstrap script
- `GET /vpn/node-agent/bundle`: serve the bundled node-agent runtime used by the bootstrap script
- `GET /vpn/nodes`: list the current node inventory

### Easy install flow

From the dashboard, use the bootstrap form and click the download button. That produces a one-time installer script for the selected country and city.

If you need to call the API directly instead:

```bash
curl -X POST http://localhost:4000/vpn/installers/script \
	-H "content-type: application/json" \
	-d '{
		"label": "Germany bootstrap node",
		"countryCode": "DE",
		"countryName": "Germany",
		"city": "Frankfurt",
		"expiresInHours": 24
	}' \
	-o dei-patrous-node-de-frankfurt.sh

chmod +x dei-patrous-node-de-frankfurt.sh
sudo ./dei-patrous-node-de-frankfurt.sh
```

The script installs WireGuard, downloads the bundled agent, creates folders and permissions, writes a hardened systemd service, generates the local machine secret, and starts the agent so the server appears as a node.

### Recommended engine

Use WireGuard as the first VPN engine under the node agent. Keep routing and firewall details hidden behind the server image or future provisioning automation. The agent should focus on registration, health, capacity, and config delivery, not low-level networking rules.

## First commands

```bash
npm install
npm run db:generate --workspace @dei-patrous/api
npm run db:push --workspace @dei-patrous/api
npm run typecheck
npm run lint
```

To bring up the local database services first:

```bash
docker compose up -d postgres redis
```

To run the full stack in containers instead:

```bash
docker compose up --build --remove-orphans
```

To run the apps independently:

```bash
npm run dev:web
npm run dev:api
```

## Suggested roadmap

1. Add a proper database layer with Prisma or Drizzle.
2. Replace the in-memory node registry with persistent node and enrollment tables.
3. Integrate BTCPay Server webhooks for invoice settlement.
4. Add session-based or token-based authentication with MFA.
5. Build a provisioning worker for WireGuard and region or IP assignment.
6. Add audit logs, abuse controls, and admin approval flows.

