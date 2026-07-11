# Dei Patrous VPN Platform

Dei Patrous is a TypeScript control plane for operating a small VPN service. It includes an admin dashboard, customer portal, Fastify API, Prisma data model, Docker Compose development stack, and a lightweight node agent for enrolling WireGuard servers.

The project is early-stage and suitable for local development, review, and extension. Do not run it as a public production service without replacing the sample secrets, reviewing the authentication and billing flows, and hardening the node provisioning path for your environment.

## Maintainer Note

This started as a personal project I worked on in my free time. Recent chat-control proposals in Europe pushed me to open source it earlier than planned, while it is still under active development. The project is not production-ready yet.

## Features

- Admin dashboard for clients, invoices, IP pools, activity, settings, and VPN nodes
- Customer portal for account and device management
- Fastify API for authentication, billing, client records, activity, settings, and node enrollment
- Prisma schema and migrations for PostgreSQL
- Redis-ready local stack for sessions, queues, and rate limiting work
- BTCPay Server configuration hooks for Bitcoin invoice integration
- Node agent bootstrap flow for registering country or city VPN servers
- Docker Compose setup for local Postgres, API, and web services

## Repository Layout

```text
apps/
  api/          Fastify API, Prisma schema, migrations, seed data
  node-agent/   Server-side enrollment and heartbeat agent
  web/          Next.js admin dashboard and customer portal
ops/
  node-agent/   Installer script helpers
docker-compose.yml
package.json
```

## Requirements

- Node.js 22 or newer
- npm 10 or newer
- Docker and Docker Compose
- PostgreSQL if you run the API outside Docker

## Quick Start

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

Start Postgres and Redis:

```bash
docker compose up -d postgres redis
```

Prepare the database:

```bash
npm run db:generate --workspace @dei-patrous/api
npm run db:push --workspace @dei-patrous/api
npm run db:seed --workspace @dei-patrous/api
```

Run the API and web app in separate terminals:

```bash
npm run dev:api
npm run dev:web
```

Open the dashboard at `http://localhost:3000` and the API health endpoint at `http://localhost:4000/health`.

## Docker

The full local stack can run through Docker Compose:

```bash
docker compose up --build --remove-orphans
```

Useful scripts:

```bash
npm run docker:up
npm run docker:up:detached
npm run docker:logs
npm run docker:down
```

The compose file exposes services on localhost:

- Web: `http://localhost:3000`
- API: `http://localhost:4000`
- Postgres: `127.0.0.1:5432`

## Environment Variables

Copy `.env.example` before running locally. The most important settings are:

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `JWT_SECRET` | Secret used to sign application sessions |
| `APP_ORIGIN` | Browser origin allowed by the API |
| `API_BASE_URL` | Internal API URL used by the Next.js app |
| `CONTROL_PLANE_PUBLIC_URL` | Public API URL used by node installers |
| `NODE_STALE_AFTER_SECONDS` | Heartbeat age after which a node is treated as stale |
| `BTCPAY_SERVER_URL` | BTCPay Server base URL |
| `BTCPAY_API_KEY` | BTCPay Server API key |
| `BTCPAY_WEBHOOK_SECRET` | BTCPay webhook signing secret |

Replace all `replace-me` and example values before using the stack outside local development.

## Seed Data

`apps/api/prisma/seed.ts` creates local demo records for nodes, clients, invoices, activity events, and accounts.

Development login examples:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `ops@dei-patrous.local` | `Admin!2026` |
| Customer | `alice@acme.com` | `Client!2026` |

These credentials are only for local seed data. Do not deploy them.

## Node Enrollment

A VPN server becomes a managed node by running the node agent with a one-time enrollment token. The control plane stores the token hash, registers the node, and returns a long-lived node token for future heartbeats.

Current node endpoints:

- `POST /vpn/enrollment-tokens`
- `GET /vpn/enrollment-tokens`
- `POST /vpn/agents/register`
- `POST /vpn/agents/heartbeat`
- `POST /vpn/installers/script`
- `GET /vpn/node-agent/bundle`
- `GET /vpn/nodes`

Create an installer script directly:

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

The installer sets up WireGuard dependencies, downloads the bundled agent, writes service files, stores the local machine secret, and starts the agent.

## Development Commands

```bash
npm run build
npm run typecheck
npm run lint
npm run format
npm run dev:api
npm run dev:web
npm run dev:node-agent
```

Prisma commands:

```bash
npm run db:generate --workspace @dei-patrous/api
npm run db:push --workspace @dei-patrous/api
npm run db:migrate:dev --workspace @dei-patrous/api
npm run db:seed --workspace @dei-patrous/api
```

## Security Notes

- Treat `.env` files, node tokens, BTCPay keys, and database dumps as secrets.
- Rotate `JWT_SECRET` and payment credentials before any shared deployment.
- Review the bootstrap installer before running it on a server you do not control.
- The seed data uses reserved and example IP ranges in places, but it should still be treated as development data only.
- Report security issues privately to the maintainers instead of opening a public issue with exploit details.

## Contributing

Contributions are welcome. Please keep changes focused and include enough context for reviewers to reproduce the behavior.

Before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run build
```

When changing the database schema, include the Prisma migration and note any seed data changes in the pull request.

## License

This project is released under the MIT License. See [LICENSE](LICENSE).
