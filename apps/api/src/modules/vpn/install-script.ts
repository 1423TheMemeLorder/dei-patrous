const nodeRuntimeVersion = "22.15.0";
const serviceName = "dei-patrous-node-agent";
const agentUser = "dei-patrous-node";
const installRoot = "/opt/dei-patrous-node-agent";
const stateDir = "/var/lib/dei-patrous-node-agent";
const configDir = "/etc/dei-patrous-node-agent";

type BuildInstallerScriptInput = {
  city: string;
  controlPlaneUrl: string;
  countryCode: string;
  countryName: string;
  enrollmentToken: string;
};

function shellEscape(value: string) {
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

export function buildInstallerScript(input: BuildInstallerScriptInput) {
  const bundleUrl = `${input.controlPlaneUrl}/vpn/node-agent/bundle`;

  return `#!/usr/bin/env bash
set -euo pipefail
umask 027

CONTROL_PLANE_URL=${shellEscape(input.controlPlaneUrl)}
ENROLLMENT_TOKEN=${shellEscape(input.enrollmentToken)}
COUNTRY_CODE=${shellEscape(input.countryCode)}
COUNTRY_NAME=${shellEscape(input.countryName)}
CITY=${shellEscape(input.city)}
AGENT_USER=${shellEscape(agentUser)}
INSTALL_ROOT=${shellEscape(installRoot)}
STATE_DIR=${shellEscape(stateDir)}
CONFIG_DIR=${shellEscape(configDir)}
SERVICE_NAME=${shellEscape(serviceName)}
NODE_RUNTIME_VERSION=${shellEscape(nodeRuntimeVersion)}
BUNDLE_URL=${shellEscape(bundleUrl)}

require_root() {
  if [[ "$(id -u)" -ne 0 ]]; then
    echo "Run this installer as root." >&2
    exit 1
  fi
}

detect_arch() {
  case "$(uname -m)" in
    x86_64) echo "x64" ;;
    aarch64|arm64) echo "arm64" ;;
    *)
      echo "Unsupported CPU architecture: $(uname -m)" >&2
      exit 1
      ;;
  esac
}

install_packages() {
  if command -v apt-get >/dev/null 2>&1; then
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y ca-certificates curl openssl tar xz-utils wireguard wireguard-tools
    return
  fi

  if command -v dnf >/dev/null 2>&1; then
    dnf install -y ca-certificates curl openssl tar xz wireguard-tools
    return
  fi

  echo "Unsupported package manager. Add WireGuard, curl, openssl, tar, and xz manually." >&2
  exit 1
}

ensure_agent_user() {
  if ! id -u "$AGENT_USER" >/dev/null 2>&1; then
    useradd --system --home "$STATE_DIR" --shell /usr/sbin/nologin "$AGENT_USER"
  fi
}

prepare_directories() {
  install -d -m 0755 "$INSTALL_ROOT"
  install -d -m 0750 -o root -g "$AGENT_USER" "$INSTALL_ROOT/bin"
  install -d -m 0750 -o root -g "$AGENT_USER" "$INSTALL_ROOT/runtime"
  install -d -m 0750 -o root -g "$AGENT_USER" "$CONFIG_DIR"
  install -d -m 0750 -o "$AGENT_USER" -g "$AGENT_USER" "$STATE_DIR"
}

install_node_runtime() {
  local arch runtime_name runtime_dir archive_name checksum_file
  arch="$(detect_arch)"
  runtime_name="node-v\${NODE_RUNTIME_VERSION}-linux-\${arch}"
  runtime_dir="$INSTALL_ROOT/runtime/\${runtime_name}"
  archive_name="\${runtime_name}.tar.xz"
  checksum_file="$INSTALL_ROOT/runtime/SHASUMS256.txt"

  if [[ -x "$runtime_dir/bin/node" ]]; then
    return
  fi

  curl -fsSL "https://nodejs.org/dist/v\${NODE_RUNTIME_VERSION}/SHASUMS256.txt" -o "$checksum_file"
  curl -fsSL "https://nodejs.org/dist/v\${NODE_RUNTIME_VERSION}/\${archive_name}" -o "$INSTALL_ROOT/runtime/\${archive_name}"
  (cd "$INSTALL_ROOT/runtime" && grep " \${archive_name}$" SHASUMS256.txt | sha256sum -c -)
  tar -xJf "$INSTALL_ROOT/runtime/\${archive_name}" -C "$INSTALL_ROOT/runtime"
  rm -f "$INSTALL_ROOT/runtime/\${archive_name}" "$checksum_file"
}

download_agent_bundle() {
  curl -fsSL "$BUNDLE_URL" -o "$INSTALL_ROOT/bin/node-agent.mjs"
  chown root:"$AGENT_USER" "$INSTALL_ROOT/bin/node-agent.mjs"
  chmod 0750 "$INSTALL_ROOT/bin/node-agent.mjs"
}

write_machine_secret() {
  if [[ ! -f "$STATE_DIR/machine-secret" ]]; then
    openssl rand -hex 32 > "$STATE_DIR/machine-secret"
  fi

  chown "$AGENT_USER":"$AGENT_USER" "$STATE_DIR/machine-secret"
  chmod 0600 "$STATE_DIR/machine-secret"
}

write_environment_file() {
  local public_ip node_hostname wg_version
  public_ip="$(curl -fsSL https://api.ipify.org)"
  node_hostname="$(hostname -f 2>/dev/null || hostname)"
  wg_version="$(wg --version 2>/dev/null | head -n 1 | cut -d' ' -f3- || echo wireguard-tools)"

  cat > "$CONFIG_DIR/node-agent.env" <<EOF
CONTROL_PLANE_URL=$CONTROL_PLANE_URL
AGENT_ENROLLMENT_TOKEN=$ENROLLMENT_TOKEN
AGENT_COUNTRY_CODE=$COUNTRY_CODE
AGENT_COUNTRY_NAME=$COUNTRY_NAME
AGENT_CITY=$CITY
AGENT_PUBLIC_IP=$public_ip
AGENT_HOSTNAME=$node_hostname
AGENT_AVAILABLE_SLOTS=200
AGENT_ENGINE=wireguard
AGENT_ENGINE_VERSION=$wg_version
AGENT_HEARTBEAT_SECONDS=30
AGENT_STATE_DIR=$STATE_DIR
AGENT_CREDENTIALS_FILE=$STATE_DIR/credentials.json
AGENT_MACHINE_SECRET_FILE=$STATE_DIR/machine-secret
EOF

  chown root:"$AGENT_USER" "$CONFIG_DIR/node-agent.env"
  chmod 0640 "$CONFIG_DIR/node-agent.env"
}

write_service_file() {
  cat > "/etc/systemd/system/\${SERVICE_NAME}.service" <<EOF
[Unit]
Description=Dei Patrous node agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
EnvironmentFile=$CONFIG_DIR/node-agent.env
WorkingDirectory=$STATE_DIR
ExecStart=$INSTALL_ROOT/runtime/node-v\${NODE_RUNTIME_VERSION}-linux-$(detect_arch)/bin/node $INSTALL_ROOT/bin/node-agent.mjs
Restart=always
RestartSec=5
User=$AGENT_USER
Group=$AGENT_USER
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$STATE_DIR $CONFIG_DIR
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
LockPersonality=true
MemoryDenyWriteExecute=true
SystemCallArchitectures=native

[Install]
WantedBy=multi-user.target
EOF
}

main() {
  require_root
  install_packages
  ensure_agent_user
  prepare_directories
  install_node_runtime
  download_agent_bundle
  write_machine_secret
  write_environment_file
  write_service_file
  systemctl daemon-reload
  systemctl enable --now "$SERVICE_NAME"
  systemctl --no-pager --full status "$SERVICE_NAME" || true
  echo "Node bootstrap complete. This server will appear in the dashboard after enrollment."
}

main "$@"
`;
}
