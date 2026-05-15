#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ── colours ───────────────────────────────────────────────────────────────────
GRN='\033[0;32m'; CYN='\033[0;36m'; GRY='\033[0;90m'; RED='\033[0;31m'; RST='\033[0m'

echo ""
echo -e "  ${CYN}dei-patrous — local dev${RST}"
echo -e "  ${GRY}─────────────────────────────────────${RST}"
echo ""

# ── 1. Docker ─────────────────────────────────────────────────────────────────
  echo -e "  ${GRY}[1/6] Checking Docker...${RST}"
if ! docker info &>/dev/null; then
  echo -e "  ${RED}✗ Docker is not running. Start it and try again.${RST}"
  exit 1
fi
echo -e "  ${GRN}✓ Docker is running${RST}"

# ── 2. Postgres ───────────────────────────────────────────────────────────────
echo -e "  ${GRY}[2/6] Starting Postgres...${RST}"
cd "$ROOT"
docker compose up postgres -d --remove-orphans &>/dev/null

for i in $(seq 1 30); do
  health=$(docker inspect --format "{{.State.Health.Status}}" \
    "$(docker compose ps -q postgres)" 2>/dev/null || true)
  [ "$health" = "healthy" ] && break
  sleep 1
done

if [ "$health" != "healthy" ]; then
  echo -e "  ${RED}✗ Postgres did not become healthy in time.${RST}"
  exit 1
fi
echo -e "  ${GRN}✓ Postgres is healthy (localhost:5432)${RST}"

# ── 3. API .env ───────────────────────────────────────────────────────────────
ENV_FILE="$ROOT/apps/api/.env"
if [ ! -f "$ENV_FILE" ]; then
  echo -e "  ${GRY}[3/6] Creating apps/api/.env...${RST}"
  cat > "$ENV_FILE" <<'EOF'
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dei_patrous
JWT_SECRET=dev-secret-change-me
APP_ORIGIN=http://localhost:3000
CONTROL_PLANE_PUBLIC_URL=http://localhost:4000
NODE_ENV=development
EOF
  echo -e "  ${GRN}✓ apps/api/.env created${RST}"
else
  echo -e "  ${GRY}[3/6] apps/api/.env already exists — skipping${RST}"
fi

# ── 4. DB schema + seed ───────────────────────────────────────────────────────
echo -e "  ${GRY}[4/5] Pushing DB schema...${RST}"
npm run db:push --workspace @dei-patrous/api &>/dev/null
echo -e "  ${GRN}✓ Database schema up to date${RST}"

echo -e "  ${GRY}[5/5] Seeding database...${RST}"
npm run db:seed --workspace @dei-patrous/api &>/dev/null
echo -e "  ${GRN}✓ Database seeded${RST}"

# ── 6. Dev servers ────────────────────────────────────────────────────────────
echo ""
echo -e "  ${CYN}[6/6] Starting dev servers...${RST}"
echo -e "  API  →  http://localhost:4000"
echo -e "  Web  →  http://localhost:3000"
echo ""
echo -e "  ${GRY}Ctrl+C stops everything.${RST}"
echo -e "  ${GRY}To also stop Postgres: docker compose down postgres${RST}"
echo ""

cleanup() {
  echo ""
  echo -e "  ${GRY}Stopping dev servers...${RST}"
  kill "$API_PID" "$WEB_PID" 2>/dev/null || true
  wait "$API_PID" "$WEB_PID" 2>/dev/null || true
  echo -e "  ${GRN}Done.${RST}"
}
trap cleanup INT TERM

npm run dev:api &
API_PID=$!

npm run dev:web &
WEB_PID=$!

wait "$API_PID" "$WEB_PID"
