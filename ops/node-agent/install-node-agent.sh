#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  ./ops/node-agent/install-node-agent.sh \
    --server-url http://control-plane:4000 \
    --enrollment-token TOKEN \
    --country-code DE \
    --country-name "Germany" \
    --city "Frankfurt"

Optional flags:
  --public-ip 203.0.113.10
  --hostname fra-1
  --available-slots 200
  --agent-dir /opt/dei-patrous-node-agent
  --service-name dei-patrous-node-agent
EOF
}

require_value() {
  local name="$1"
  local value="$2"

  if [[ -z "$value" ]]; then
    echo "missing required value: $name" >&2
    exit 1
  fi
}

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

SERVER_URL=""
ENROLLMENT_TOKEN=""
COUNTRY_CODE=""
COUNTRY_NAME=""
CITY=""
PUBLIC_IP=""
NODE_HOSTNAME="$(hostname)"
AVAILABLE_SLOTS="200"
AGENT_DIR="/opt/dei-patrous-node-agent"
SERVICE_NAME="dei-patrous-node-agent"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --server-url)
      SERVER_URL="${2:-}"
      shift 2
      ;;
    --enrollment-token)
      ENROLLMENT_TOKEN="${2:-}"
      shift 2
      ;;
    --country-code)
      COUNTRY_CODE="${2:-}"
      shift 2
      ;;
    --country-name)
      COUNTRY_NAME="${2:-}"
      shift 2
      ;;
    --city)
      CITY="${2:-}"
      shift 2
      ;;
    --public-ip)
      PUBLIC_IP="${2:-}"
      shift 2
      ;;
    --hostname)
      NODE_HOSTNAME="${2:-}"
      shift 2
      ;;
    --available-slots)
      AVAILABLE_SLOTS="${2:-}"
      shift 2
      ;;
    --agent-dir)
      AGENT_DIR="${2:-}"
      shift 2
      ;;
    --service-name)
      SERVICE_NAME="${2:-}"
      shift 2
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "unknown argument: $1" >&2
      usage
      exit 1
      ;;
  esac
done

require_value "server-url" "$SERVER_URL"
require_value "enrollment-token" "$ENROLLMENT_TOKEN"
require_value "country-code" "$COUNTRY_CODE"
require_value "country-name" "$COUNTRY_NAME"
require_value "city" "$CITY"

if [[ -z "$PUBLIC_IP" ]]; then
  PUBLIC_IP="$(curl -fsSL https://api.ipify.org)"
fi

if ! command -v node >/dev/null 2>&1; then
  echo "node is required before running this installer" >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required before running this installer" >&2
  exit 1
fi

sudo mkdir -p "$AGENT_DIR"

cat <<EOF | sudo tee "$AGENT_DIR/node-agent.env" >/dev/null
CONTROL_PLANE_URL=$SERVER_URL
AGENT_ENROLLMENT_TOKEN=$ENROLLMENT_TOKEN
AGENT_COUNTRY_CODE=$COUNTRY_CODE
AGENT_COUNTRY_NAME=$COUNTRY_NAME
AGENT_CITY=$CITY
AGENT_PUBLIC_IP=$PUBLIC_IP
AGENT_HOSTNAME=$NODE_HOSTNAME
AGENT_AVAILABLE_SLOTS=$AVAILABLE_SLOTS
AGENT_ENGINE=wireguard
AGENT_ENGINE_VERSION=wireguard-tools
AGENT_HEARTBEAT_SECONDS=30
EOF

pushd "$REPO_ROOT" >/dev/null
npm install
npm run build --workspace @dei-patrous/node-agent
popd >/dev/null

cat <<EOF | sudo tee "/etc/systemd/system/$SERVICE_NAME.service" >/dev/null
[Unit]
Description=Dei Patrous node agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
EnvironmentFile=$AGENT_DIR/node-agent.env
WorkingDirectory=$REPO_ROOT
ExecStart=$(command -v node) $REPO_ROOT/apps/node-agent/dist/index.js
Restart=always
RestartSec=5
User=root

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now "$SERVICE_NAME"

echo "node agent installed"
echo "service: $SERVICE_NAME"
echo "env file: $AGENT_DIR/node-agent.env"