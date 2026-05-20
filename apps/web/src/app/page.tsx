import { redirect } from "next/navigation";
import Link from "next/link";
import { defaultRedirectForRole, getSession } from "./_lib/auth";
import { BRAND_NAME, BRAND_TAGLINE, BrandMark } from "./components/Brand";

export default async function RootPage() {
  const session = await getSession();
  if (session) {
    redirect(defaultRedirectForRole(session.role));
  }

  return (
    <main className="landing-page">
      <nav className="landing-nav" aria-label="Site navigation">
        <Link href="/" className="landing-brand">
          <span className="landing-brand-mark">
            <BrandMark size={16} label={`${BRAND_NAME} logo`} />
          </span>
          <span>{BRAND_NAME}</span>
        </Link>
        <div className="landing-nav-links">
          <a href="#network">Network</a>
          <a href="#plans">Plans</a>
          <Link href="/sign-in?role=customer">Customer portal</Link>
          <Link href="/sign-in?role=admin" className="btn btn-secondary btn-sm">
            Admin sign in
          </Link>
        </div>
      </nav>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <div className="landing-eyebrow">WireGuard VPN provider platform</div>
          <h1>{BRAND_NAME}</h1>
          <p>{BRAND_TAGLINE}</p>
          <div className="landing-actions">
            <Link href="/sign-in?role=customer" className="btn btn-primary btn-lg">
              Open customer portal
            </Link>
            <Link href="/sign-in?role=admin" className="btn btn-secondary btn-lg">
              Manage network
            </Link>
          </div>
          <div className="landing-trust-row" aria-label="Service highlights">
            <span>No shared passwords</span>
            <span>Per-device configs</span>
            <span>Live node telemetry</span>
          </div>
        </div>

        <div className="landing-network-visual" aria-label="VPN network operations preview">
          <div className="landing-map-header">
            <span>Global exit network</span>
            <span className="badge badge-green">Operational</span>
          </div>
          <div className="landing-node-grid">
            {[
              ["DE", "Frankfurt", "45 tunnels", "18 ms"],
              ["US", "New York", "72 tunnels", "31 ms"],
              ["GB", "London", "38 tunnels", "24 ms"],
              ["SG", "Singapore", "33 tunnels", "55 ms"],
              ["AU", "Sydney", "29 tunnels", "81 ms"],
              ["FR", "Paris", "51 tunnels", "28 ms"],
            ].map(([cc, city, tunnels, latency]) => (
              <div className="landing-node-card" key={city}>
                <div className="landing-node-top">
                  <span className="landing-node-code">{cc}</span>
                  <span className="dot dot-green" />
                </div>
                <div className="landing-node-city">{city}</div>
                <div className="landing-node-meta">
                  <span>{tunnels}</span>
                  <span>{latency}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="landing-signal-band">
            <div>
              <span className="landing-signal-label">Capacity</span>
              <strong>1,512 slots</strong>
            </div>
            <div>
              <span className="landing-signal-label">Protocol</span>
              <strong>WireGuard</strong>
            </div>
            <div>
              <span className="landing-signal-label">Control</span>
              <strong>Per device</strong>
            </div>
          </div>
        </div>
      </section>

      <section id="network" className="landing-section">
        <div className="landing-section-head">
          <h2>Built for running a VPN service, not just selling one.</h2>
          <p>
            Monitor nodes, drain capacity, issue customer configs, track billing status, and keep
            the subscriber experience clean from first login to device revocation.
          </p>
        </div>
        <div className="landing-feature-grid">
          <div className="landing-feature">
            <span className="landing-feature-kicker">Operations</span>
            <h3>Fleet health and capacity</h3>
            <p>Heartbeat status, tunnel counts, CPU, RAM, latency, packet loss, and IP headroom.</p>
          </div>
          <div className="landing-feature">
            <span className="landing-feature-kicker">Customers</span>
            <h3>Subscriber access control</h3>
            <p>Plans, payment state, access windows, device limits, and suspend/reactivate flows.</p>
          </div>
          <div className="landing-feature">
            <span className="landing-feature-kicker">Security</span>
            <h3>Per-device WireGuard profiles</h3>
            <p>Every device gets its own config and can be revoked without touching the account.</p>
          </div>
        </div>
      </section>

      <section id="plans" className="landing-section landing-plans">
        <div className="landing-section-head">
          <h2>VPN plans that map to real operating limits.</h2>
          <p>Simple tiers for individual users, power users, and organizations.</p>
        </div>
        <div className="landing-plan-grid">
          {[
            ["Free", "1 device", "Best for testing private access."],
            ["Pro", "5 devices", "Multi-device VPN access with priority regions."],
            ["Enterprise", "15+ devices", "Team access, dedicated support, and managed regions."],
          ].map(([name, limit, desc]) => (
            <div className="landing-plan" key={name}>
              <h3>{name}</h3>
              <strong>{limit}</strong>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
