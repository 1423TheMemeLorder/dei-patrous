"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandMark, BRAND_NAME } from "../components/Brand";
import "./landing.css";

interface MeshNode {
  id: string;
  name: string;
  ip: string;
  status: "active" | "offline";
  latency: number;
  cpu: number;
  x: number;
  y: number;
}

const INITIAL_NODES: MeshNode[] = [
  { id: "de", name: "Frankfurt Gateway", ip: "95.217.xxx.xxx", status: "active", latency: 12, cpu: 32, x: 250, y: 120 },
  { id: "us", name: "New York Edge", ip: "185.112.xxx.xxx", status: "active", latency: 24, cpu: 15, x: 120, y: 260 },
  { id: "jp", name: "Tokyo Gate", ip: "210.140.xxx.xxx", status: "active", latency: 45, cpu: 22, x: 420, y: 240 },
  { id: "is", name: "Reykjavik Fortress", ip: "185.22.xxx.xxx", status: "active", latency: 50, cpu: 8, x: 280, y: 320 },
];

export default function HomePage() {
  const [nodes, setNodes] = useState<MeshNode[]>(INITIAL_NODES);
  const [selectedNode, setSelectedNode] = useState<MeshNode>(INITIAL_NODES[0]!);
  
  // Console state
  const [terminalInput, setTerminalInput] = useState("");
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "DEI PATROUS COCKPIT BOOT v1.4.2-STABLE",
    "Initializing secure kernel interface...",
    "Loaded 24 global exit gateways.",
    "SSO / LDAP directory provider synchronized.",
    "Type 'help' or click navbar triggers to issue commands.",
  ]);

  // Workspace tab states
  const [activeRightTab, setActiveRightTab] = useState<"deployment" | "licensing" | "manifesto" | "faq">("deployment");
  const [mintedConfig, setMintedConfig] = useState<string | null>(null);
  const [isMinting, setIsMinting] = useState(false);
  const [copiedCompose, setCopiedCompose] = useState(false);

  // Dynamic Telemetry Simulator
  useEffect(() => {
    const telemetryInterval = setInterval(() => {
      setNodes(prev => {
        const next = prev.map(n => ({
          ...n,
          latency: Math.max(4, n.latency + Math.floor((Math.random() - 0.5) * 6)),
          cpu: Math.max(2, Math.min(98, n.cpu + Math.floor((Math.random() - 0.5) * 8))),
        }));
        const currentSelected = next.find(n => n.id === selectedNode.id);
        if (currentSelected) {
          setSelectedNode(currentSelected);
        }
        return next;
      });
    }, 3000);

    return () => clearInterval(telemetryInterval);
  }, [selectedNode.id]);

  // Terminal command handler
  const executeCommand = (cmdText: string) => {
    const cleanCmd = cmdText.trim().toLowerCase();
    let response: string[] = [];

    if (cleanCmd === "help") {
      response = [
        `> ${cmdText}`,
        "Available Commands:",
        "  help              Show this documentation guide",
        "  features          Print core system capabilities",
        "  pricing           Display operational licensing tiers",
        "  manifesto         Show privacy audit details",
        "  faq               Retrieve diagnostic knowledge base",
        "  clear             Clear terminal scroll buffer",
      ];
    } else if (cleanCmd === "features") {
      setActiveRightTab("manifesto");
      response = [
        `> ${cmdText}`,
        "SYSTEM CAPABILITIES:",
        "  [1] Automatic Node Enrollment: One-command daemon onboarding script.",
        "  [2] Infrastructure Ownership: Databases, configs, keys stored locally.",
        "  [3] Global exit fleet support with multi-region custom routing.",
        "  [4] Enterprise OIDC/SAML and LDAP directory integration.",
        "  [5] Direct P2P Bitcoin payments via integrated BTCPay Server.",
      ];
    } else if (cleanCmd === "pricing") {
      setActiveRightTab("licensing");
      response = [
        `> ${cmdText}`,
        "OPERATIONAL LICENSE TIERS:",
        "  - Community Core ($0): 1 exit gateway, manual WireGuard setups.",
        "  - Operator ($49/mo): Up to 5 exit node clusters, BTCPay Server integration.",
        "  - Global Mesh ($199/mo): Unlimited gateways, SSO/LDAP sync, custom routing.",
      ];
    } else if (cleanCmd === "manifesto") {
      setActiveRightTab("manifesto");
      response = [
        `> ${cmdText}`,
        "SECURITY MODEL & TRUST POLICY:",
        "  - Retained Metadata: Designed to minimize logging footprints.",
        "  - No traffic routing logs, DNS query database, or credit card records.",
        "  - All cryptographic keys remain under the client's direct storage.",
      ];
    } else if (cleanCmd === "faq") {
      setActiveRightTab("faq");
      response = [
        `> ${cmdText}`,
        "SYSTEM KNOWLEDGE BASE:",
        "  - Server Requirement: Yes, bring any standard Linux VM node.",
        "  - Bitcoin Dependency: Optional, manual configurations can override billing.",
        "  - Traffic Logs: None collected by the central stack.",
      ];
    } else if (cleanCmd === "clear") {
      setTerminalLogs([]);
      setTerminalInput("");
      return;
    } else if (cleanCmd) {
      response = [
        `> ${cmdText}`,
        `Command not found: '${cleanCmd}'. Type 'help' for commands.`,
      ];
    }

    if (response.length > 0) {
      setTerminalLogs(prev => [...prev, ...response]);
    }
    setTerminalInput("");
  };

  const handleCopyCompose = () => {
    navigator.clipboard.writeText("curl -sSL https://dei-patrous.io/docker-compose.yml > docker-compose.yml && docker compose up -d");
    setCopiedCompose(true);
    setTimeout(() => setCopiedCompose(false), 2000);
  };

  // WG Config minter simulator
  const handleMintConfig = () => {
    setIsMinting(true);
    setMintedConfig(null);
    setTimeout(() => {
      const generated = `[Interface]
PrivateKey = ${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}=
Address = 10.0.0.2/32, fd00::2/128
DNS = 1.1.1.1, 8.8.8.8

[Peer]
PublicKey = ${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}=
Endpoint = ${selectedNode.ip}:51820
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25`;
      
      setMintedConfig(generated);
      setIsMinting(false);
      setTerminalLogs(prev => [
        ...prev,
        `[SUCCESS] Minted WireGuard Client Profile for ${selectedNode.name}.`,
      ]);
    }, 1500);
  };

  return (
    <div className="dp-console-wrapper">
      {/* HUD Bar */}
      <header className="dp-hud-bar">
        <Link href="/" className="dp-hud-logo">
          <BrandMark size={14} />
          <span>{BRAND_NAME} // SYSTEM OVERSEER</span>
        </Link>
        
        <div className="dp-hud-ticker">
          <span className="dp-ticker-item">
            <span className="dp-ticker-dot green"></span>
            ACTIVE GATEWAYS: 24
          </span>
          <span className="dp-ticker-item">
            CONFIGS MINTER: OPERATIONAL
          </span>
          <span className="dp-ticker-item">
            PEAK CAP: 2.41 GBPS
          </span>
          <span className="dp-ticker-item">
            SSO INTEGRATION: SYNCED
          </span>
        </div>

        <div className="dp-hud-actions">
          <Link href="/sign-in" className="dp-hud-btn">
            ACCESS CONTROLLER SIGN IN
          </Link>
        </div>
      </header>

      {/* Grid Console workspace */}
      <div className="dp-workspace-grid">
        {/* Left Area - Interactive System Terminal */}
        <section className="dp-workspace-panel dp-panel-terminal">
          <div className="dp-panel-hdr">
            <span className="dp-panel-title">INTERFACE TERMINAL</span>
            <span className="dp-panel-mode">SHELL INTERACTIVE</span>
          </div>

          <div className="dp-terminal-output">
            {terminalLogs.map((log, idx) => (
              <div key={idx} className="dp-terminal-line">
                {log.startsWith(">") ? (
                  <span className="dp-term-cmd">{log}</span>
                ) : log.includes("[SUCCESS]") ? (
                  <span className="dp-term-success">{log}</span>
                ) : log.includes("[WARN]") ? (
                  <span className="dp-term-warn">{log}</span>
                ) : (
                  <span>{log}</span>
                )}
              </div>
            ))}
          </div>

          <form 
            onSubmit={e => {
              e.preventDefault();
              executeCommand(terminalInput);
            }} 
            className="dp-terminal-input-row"
          >
            <span className="dp-prompt">&gt;_</span>
            <input 
              type="text" 
              className="dp-term-input" 
              placeholder="Type command (e.g. 'help', 'features', 'pricing')..."
              value={terminalInput}
              onChange={e => setTerminalInput(e.target.value)}
            />
          </form>

          {/* Quick links to terminal inputs */}
          <div className="dp-terminal-shortcuts">
            <span>QUICK PARSE:</span>
            <button type="button" onClick={() => executeCommand("features")}>features</button>
            <button type="button" onClick={() => executeCommand("pricing")}>pricing</button>
            <button type="button" onClick={() => executeCommand("manifesto")}>manifesto</button>
            <button type="button" onClick={() => executeCommand("faq")}>faq</button>
          </div>
        </section>

        {/* Center Area - Mesh Topology Map & Config Minter */}
        <section className="dp-workspace-panel dp-panel-mesh">
          <div className="dp-panel-hdr">
            <span className="dp-panel-title">MESH TOPOLOGY MAP</span>
            <span className="dp-panel-mode">{selectedNode.name} ACTIVE</span>
          </div>

          {/* Topology Screen */}
          <div className="dp-mesh-visual-container">
            <svg viewBox="0 0 540 400" className="dp-mesh-svg">
              {/* Grid Lines */}
              <defs>
                <pattern id="dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.03)" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dot-grid)" />

              {/* Connecting Mesh Lines */}
              {nodes.map((node, i) => (
                <g key={`mesh-group-${node.id}`}>
                  {nodes.slice(i + 1).map(other => (
                    <line
                      key={`line-${node.id}-${other.id}`}
                      x1={node.x}
                      y1={node.y}
                      x2={other.x}
                      y2={other.y}
                      stroke={selectedNode.id === node.id || selectedNode.id === other.id ? "rgba(168, 85, 247, 0.25)" : "rgba(255,255,255,0.03)"}
                      strokeWidth={selectedNode.id === node.id || selectedNode.id === other.id ? "1.5" : "1"}
                    />
                  ))}
                </g>
              ))}

              {/* Animated Datapackets */}
              {nodes.map(n => {
                if (n.id === selectedNode.id) return null;
                return (
                  <circle 
                    key={`packet-${n.id}`} 
                    r="3" 
                    fill="var(--dp-accent-cyan)"
                  >
                    <animateMotion
                      dur="3s"
                      repeatCount="indefinite"
                      path={`M ${n.x} ${n.y} L ${selectedNode.x} ${selectedNode.y}`}
                    />
                  </circle>
                );
              })}

              {/* Central Client Node */}
              <circle cx="270" cy="200" r="8" fill="#ffffff" stroke="rgba(255,255,255,0.2)" strokeWidth="4" />
              <text x="270" y="185" textAnchor="middle" fill="#ffffff" fontSize="10" fontFamily="var(--dp-font-mono)">CLIENT wg0</text>

              {/* Node Icons */}
              {nodes.map(node => (
                <g 
                  key={node.id} 
                  className={`dp-mesh-node-group ${selectedNode.id === node.id ? "selected" : ""}`}
                  onClick={() => setSelectedNode(node)}
                  style={{ cursor: "pointer" }}
                >
                  <circle 
                    cx={node.x} 
                    cy={node.y} 
                    r="12" 
                    fill={selectedNode.id === node.id ? "rgba(168, 85, 247, 0.2)" : "rgba(6, 8, 16, 0.8)"}
                    stroke={selectedNode.id === node.id ? "var(--dp-accent-purple)" : "rgba(255,255,255,0.15)"}
                    strokeWidth="2"
                  />
                  <circle cx={node.x} cy={node.y} r="4" fill={selectedNode.id === node.id ? "var(--dp-accent-purple)" : "rgba(255,255,255,0.4)"} />
                  <text 
                    x={node.x} 
                    y={node.y + 26} 
                    textAnchor="middle" 
                    fill={selectedNode.id === node.id ? "#ffffff" : "var(--dp-text-secondary)"} 
                    fontSize="11" 
                    fontFamily="var(--dp-font-title)"
                    fontWeight={selectedNode.id === node.id ? "bold" : "normal"}
                  >
                    {node.name.split(" ")[0]}
                  </text>
                </g>
              ))}
            </svg>

            {/* Inspect Panel Overlay */}
            <div className="dp-mesh-inspect">
              <div className="dp-inspect-title">{selectedNode.name}</div>
              <div className="dp-inspect-ip">{selectedNode.ip}</div>
              <div className="dp-inspect-stats">
                <div>
                  <span className="dp-ins-label">LATENCY</span>
                  <span className="dp-ins-val">{selectedNode.latency}ms</span>
                </div>
                <div>
                  <span className="dp-ins-label">CPU LOAD</span>
                  <span className="dp-ins-val">{selectedNode.cpu}%</span>
                </div>
                <div>
                  <span className="dp-ins-label">STATUS</span>
                  <span className="dp-ins-val" style={{ color: "var(--dp-accent-emerald)" }}>ONLINE</span>
                </div>
              </div>
            </div>
          </div>

          {/* Config minting interface */}
          <div className="dp-config-minter-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h4 style={{ margin: 0, fontFamily: "var(--dp-font-title)", fontSize: "14px" }}>WireGuard Profile Generator</h4>
                <p style={{ margin: 0, fontSize: "11px", color: "var(--dp-text-secondary)" }}>Mint a config routing through {selectedNode.name}.</p>
              </div>
              <button 
                type="button" 
                onClick={handleMintConfig} 
                disabled={isMinting}
                className="dp-btn dp-btn-primary" 
                style={{ padding: "10px 20px", fontSize: "12px", border: "none" }}
              >
                {isMinting ? "MINTING ACCESS PEER..." : "MINT CLIENT CONFIG"}
              </button>
            </div>

            {mintedConfig && (
              <div className="dp-compose-code-box" style={{ marginTop: "12px", animation: "dp-zoom 0.2s forwards" }}>
                <pre style={{ maxHeight: "120px", overflowY: "auto" }}>
                  <code>{mintedConfig}</code>
                </pre>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(mintedConfig);
                    setCopiedCompose(true);
                    setTimeout(() => setCopiedCompose(false), 2000);
                  }} 
                  className="dp-compose-copy-btn"
                >
                  {copiedCompose ? "Copied!" : "Copy Configuration Code"}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Area - Operations Center Workspace */}
        <section className="dp-workspace-panel dp-panel-ops">
          <div className="dp-panel-hdr">
            <div className="dp-ops-tabs">
              <button 
                className={`dp-ops-tab ${activeRightTab === "deployment" ? "active" : ""}`}
                onClick={() => setActiveRightTab("deployment")}
              >
                DEPLOYMENT
              </button>
              <button 
                className={`dp-ops-tab ${activeRightTab === "licensing" ? "active" : ""}`}
                onClick={() => setActiveRightTab("licensing")}
              >
                LICENSING
              </button>
              <button 
                className={`dp-ops-tab ${activeRightTab === "manifesto" ? "active" : ""}`}
                onClick={() => setActiveRightTab("manifesto")}
              >
                MANIFESTO
              </button>
              <button 
                className={`dp-ops-tab ${activeRightTab === "faq" ? "active" : ""}`}
                onClick={() => setActiveRightTab("faq")}
              >
                FAQ
              </button>
            </div>
          </div>

          <div className="dp-ops-content">
            {activeRightTab === "deployment" && (
              <div className="dp-ops-body" style={{ animation: "dp-zoom 0.2s forwards" }}>
                <h3>Initialize Private VPN Node Stack</h3>
                <p>Run Dei Patrous on your own sovereign hardware. Set up databases, configuration builders, and lightning billing engines instantly.</p>
                
                <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "20px" }}>
                  <div className="dp-ops-action-card">
                    <h5>Docker Compose (Self-Hosted Stack)</h5>
                    <p style={{ fontSize: "12px", color: "var(--dp-text-secondary)" }}>Connect Postgres, WireGuard node agents, and BTCPay Server database directly inside your workspace.</p>
                    <div className="dp-compose-code-box" style={{ marginTop: "8px" }}>
                      <pre>
                        <code>curl -sSL https://dei-patrous.io/docker-compose.yml &gt; docker-compose.yml && docker compose up -d</code>
                      </pre>
                      <button onClick={handleCopyCompose} className="dp-compose-copy-btn">
                        {copiedCompose ? "Copied" : "Copy Deployment script"}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <Link href="/sign-in?role=admin" className="dp-btn dp-btn-primary" style={{ border: "none", fontSize: "12px", padding: "12px" }}>
                      Initialize Cloud Stack
                    </Link>
                    <Link href="/sign-in?role=customer" className="dp-btn dp-btn-secondary" style={{ fontSize: "12px", padding: "12px" }}>
                      Launch Client Portal Demo
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeRightTab === "licensing" && (
              <div className="dp-ops-body" style={{ animation: "dp-zoom 0.2s forwards" }}>
                <h3>Sovereign Node Licensing</h3>
                <p>Choose the operational scale that matches your network topology requirements.</p>

                <div className="dp-pricing-cards-mini" style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
                  <div className="dp-ops-action-card">
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>Community Core</strong>
                      <span>$0 / forever</span>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--dp-text-secondary)" }}>1 exit node, manual setups, community support, open-source core features.</p>
                  </div>

                  <div className="dp-ops-action-card active">
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>Operator License</strong>
                      <span style={{ color: "var(--dp-accent-purple)" }}>$49 / month</span>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--dp-text-secondary)" }}>Up to 5 exit node clusters, automatic node enrollment, BTCPay Server billing integration, client portal access.</p>
                  </div>

                  <div className="dp-ops-action-card">
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>Global Mesh</strong>
                      <span>$199 / month</span>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--dp-text-secondary)" }}>Unlimited gateways, multi-region routing, white-label client portals, Enterprise SSO & LDAP integration, priority support.</p>
                  </div>
                </div>
              </div>
            )}

            {activeRightTab === "manifesto" && (
              <div className="dp-ops-body" style={{ animation: "dp-zoom 0.2s forwards" }}>
                <h3>Security Model & Compliance</h3>
                <p>We believe private networks should remain cryptographically sovereign. Read our audit logs policy:</p>
                
                <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "16px" }}>
                  <div className="dp-ops-action-card">
                    <h5>You Own Everything</h5>
                    <p style={{ fontSize: "12.5px" }}>All WireGuard configs, encryption profiles, private keys, and Postgres user databases are hosted in your isolated virtual machines. We have zero database access.</p>
                  </div>

                  <div className="dp-ops-action-card">
                    <h5>Designed to Minimize Metadata</h5>
                    <p style={{ fontSize: "12.5px" }}>The control plane does not logs client traffic packets or record DNS request indices. Storage limits are customizable under your private server administration guidelines.</p>
                  </div>

                  <div className="dp-ops-action-card">
                    <h5>Compliance details</h5>
                    <p style={{ fontSize: "12.5px" }}>No credit card storage or customer bank connections are required. Bitcoin payment confirmations are routed via P2P public ledger addresses directly to your own wallet.</p>
                  </div>
                </div>
              </div>
            )}

            {activeRightTab === "faq" && (
              <div className="dp-ops-body" style={{ animation: "dp-zoom 0.2s forwards", maxHeight: "80vh", overflowY: "auto" }}>
                <h3>Operational KB (FAQ)</h3>
                
                <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
                  <div>
                    <h5 style={{ margin: "0 0 4px", fontSize: "13px" }}>Do I need to own my own servers?</h5>
                    <p style={{ margin: 0, fontSize: "12px", color: "var(--dp-text-secondary)" }}>
                      Yes. You provide standard Linux virtual instances, and the Dei Patrous agent enrolls them as gateways.
                    </p>
                  </div>

                  <div>
                    <h5 style={{ margin: "0 0 4px", fontSize: "13px" }}>Can I run this without Bitcoin?</h5>
                    <p style={{ margin: 0, fontSize: "12px", color: "var(--dp-text-secondary)" }}>
                      Yes. Billing verification can be disabled to manage accounts manually or link non-crypto gateways via API.
                    </p>
                  </div>

                  <div>
                    <h5 style={{ margin: "0 0 4px", fontSize: "13px" }}>Is this a consumer VPN app?</h5>
                    <p style={{ margin: 0, fontSize: "12px", color: "var(--dp-text-secondary)" }}>
                      No. Dei Patrous is a WireGuard control plane system for developers, companies, and paid VPN entrepreneurs.
                    </p>
                  </div>

                  <div>
                    <h5 style={{ margin: "0 0 4px", fontSize: "13px" }}>Can I white-label the client portal?</h5>
                    <p style={{ margin: 0, fontSize: "12px", color: "var(--dp-text-secondary)" }}>
                      Yes. Customize logo assets, support details, and configuration variables on the Global Mesh license tier.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Tac Bar Footer */}
      <footer className="dp-hud-footer">
        <span>SECURITY ENFORCED // OPERATOR DATA ENCRYPTED // PUBLIC KEY SYSTEM ACTIVE</span>
        <span>&copy; 2026 {BRAND_NAME} INC.</span>
      </footer>
    </div>
  );
}
