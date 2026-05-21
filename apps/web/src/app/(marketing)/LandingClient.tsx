"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BRAND_NAME, BrandMark } from "../components/Brand";

type LocationNode = {
  city: string;
  code: string;
  flag: string;
  load: number;
  ping: number;
  x: number;
  y: number;
};

const LOCATIONS: LocationNode[] = [
  { city: "Frankfurt", code: "DE", flag: "🇩🇪", load: 21, ping: 8, x: 238, y: 126 },
  { city: "London", code: "GB", flag: "🇬🇧", load: 32, ping: 14, x: 178, y: 150 },
  { city: "New York", code: "US", flag: "🇺🇸", load: 39, ping: 28, x: 88, y: 222 },
  { city: "Sydney", code: "AU", flag: "🇦🇺", load: 27, ping: 44, x: 438, y: 258 },
];

const DEFAULT_LOCATION = LOCATIONS[0] ?? {
  city: "Frankfurt",
  code: "DE",
  flag: "🇩🇪",
  load: 21,
  ping: 8,
  x: 238,
  y: 126,
};

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function LandingClient() {
  const [locations, setLocations] = useState<LocationNode[]>(LOCATIONS);
  const [selected, setSelected] = useState<LocationNode>(DEFAULT_LOCATION);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLocations((current) => {
        const next = current.map((location) => ({
          ...location,
          load: Math.min(92, Math.max(18, location.load + Math.floor((Math.random() - 0.5) * 6))),
          ping: Math.max(8, location.ping + Math.floor((Math.random() - 0.5) * 4)),
        }));
        setSelected(
          (prev) => next.find((location) => location.city === prev.city) ?? DEFAULT_LOCATION,
        );
        return next;
      });
    }, 2800);

    return () => window.clearInterval(timer);
  }, []);

  const toggleFaq = (index: number) => {
    setActiveFaqIndex(activeFaqIndex === index ? null : index);
  };

  return (
    <div className="dp-console-wrapper dp-public-site">
      <div className="dp-grid-overlay" />
      <div className="dp-hero-noise" />
      <div className="dp-radial-glows">
        <div className="dp-glow-1" />
        <div className="dp-glow-2" />
      </div>

      <nav className="dp-client-nav">
        <div className={`dp-client-nav-inner ${isMobileMenuOpen ? "mobile-open" : ""}`}>
          <Link href="/" className="dp-client-nav-brand">
            <span className="dp-client-nav-mark">
              <BrandMark size={18} />
            </span>
            <span>{BRAND_NAME}</span>
          </Link>

          <div className="dp-client-nav-status">
            <span className="dp-ticker-dot green" />
            Network Status: Online
          </div>

          <div className="dp-client-nav-links">
            {/* biome-ignore lint/a11y/useValidAnchor: anchor link to section */}
            <a
              href="#features"
              className="dp-nav-item-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Features
            </a>
            {/* biome-ignore lint/a11y/useValidAnchor: anchor link to section */}
            <a
              href="#setup"
              className="dp-nav-item-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              How It Works
            </a>
            {/* biome-ignore lint/a11y/useValidAnchor: anchor link to section */}
            <a href="#faq" className="dp-nav-item-link" onClick={() => setIsMobileMenuOpen(false)}>
              FAQ
            </a>
          </div>

          <div className="dp-client-nav-actions">
            <Link href="/sign-in" className="dp-client-nav-login">
              Client Portal
            </Link>
          </div>

          <button
            type="button"
            className="dp-mobile-nav-toggle"
            aria-label="Toggle navigation menu"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="dp-client-hero">
          <div className="dp-client-hero-inner">
            <div className="dp-client-hero-copy">
              <div className="dp-hero-eyebrow">
                <span className="dp-ticker-dot green" />
                Fast. Private. Reliable.
              </div>
              <h1 className="dp-hero-title dp-text-glow-gradient">
                Private VPN access. Made simple.
              </h1>
              <p className="dp-hero-subtitle">
                Get connected in seconds, no technical setup required. Sign in, choose your
                location, download your profile, and connect through a secure, encrypted WireGuard
                tunnel.
              </p>
              <div className="dp-hero-ctas">
                <Link href="/sign-in" className="dp-btn dp-btn-primary">
                  Open Portal
                  <ArrowIcon />
                </Link>
                <a href="#features" className="dp-btn dp-btn-secondary">
                  Explore Features
                </a>
              </div>
            </div>

            {/* VPN Interactive Dashboard Card */}
            <div className="dp-client-visual" aria-label="VPN connection status">
              <div className="dp-client-visual-hdr">
                <div className="dp-demo-card-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <span>SECURE CONNECTION</span>
                <strong>Connected via {selected.city}</strong>
              </div>

              <div className="dp-connection-summary">
                <span>Connection Status</span>
                <p>
                  Your traffic is protected and routed through a fast, encrypted WireGuard tunnel.
                </p>
              </div>

              <div className="dp-client-map-container">
                <svg
                  viewBox="0 0 520 300"
                  className="dp-client-map"
                  role="img"
                  aria-label="Available VPN locations connected to your device"
                >
                  <defs>
                    <pattern id="client-grid" width="22" height="22" patternUnits="userSpaceOnUse">
                      <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.03)" />
                    </pattern>
                  </defs>
                  <rect width="520" height="300" fill="url(#client-grid)" />

                  {/* Glowing rings under central YOU node */}
                  <circle
                    cx="260"
                    cy="162"
                    r="18"
                    fill="rgba(56,189,248,0.06)"
                    stroke="rgba(56,189,248,0.15)"
                    strokeWidth="1"
                  />
                  <circle cx="260" cy="162" r="8" fill="#fff" />
                  <text x="260" y="145" textAnchor="middle" className="dp-client-map-label">
                    YOU
                  </text>

                  {locations.map((location) => {
                    const isSelected = selected.city === location.city;
                    return (
                      <g key={location.city}>
                        <line
                          x1="260"
                          y1="162"
                          x2={location.x}
                          y2={location.y}
                          stroke={isSelected ? "var(--dp-accent-purple)" : "rgba(255,255,255,0.06)"}
                          strokeWidth={isSelected ? 2.5 : 1}
                          strokeDasharray={isSelected ? "6, 4" : "none"}
                          style={isSelected ? { animation: "dp-dash 1.5s linear infinite" } : {}}
                        />
                        {/* biome-ignore lint/a11y/useKeyWithClickEvents: Interactive SVG node selection */}
                        <g
                          className={`dp-mesh-node-group ${isSelected ? "selected" : ""}`}
                          onClick={() => setSelected(location)}
                        >
                          <circle
                            cx={location.x}
                            cy={location.y}
                            r="13"
                            fill={isSelected ? "rgba(192,132,252,0.15)" : "rgba(6,8,16,0.9)"}
                            stroke={
                              isSelected ? "var(--dp-accent-purple)" : "rgba(255,255,255,0.15)"
                            }
                            strokeWidth="1.5"
                          />
                          <circle
                            cx={location.x}
                            cy={location.y}
                            r="4"
                            fill={isSelected ? "var(--dp-accent-purple)" : "var(--dp-accent-cyan)"}
                          />
                          <text
                            x={location.x}
                            y={location.y + 26}
                            textAnchor="middle"
                            className="dp-client-map-city"
                            style={isSelected ? { fill: "#fff", fontWeight: "700" } : {}}
                          >
                            {location.city}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Location Switcher */}
              <div className="dp-location-switcher" aria-label="Available locations">
                {locations.map((location) => (
                  <button
                    key={location.city}
                    type="button"
                    className={selected.city === location.city ? "active" : ""}
                    onClick={() => setSelected(location)}
                  >
                    <span>{location.flag}</span>
                    {location.city}
                  </button>
                ))}
              </div>

              {/* Real-time stats */}
              <div className="dp-client-connection-card">
                <div>
                  <span>Selected Location</span>
                  <strong>{selected.city}</strong>
                </div>
                <div>
                  <span>Ping</span>
                  <strong>{selected.ping} ms</strong>
                </div>
                <div>
                  <span>Server Load</span>
                  <strong>{selected.load}%</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid Section */}
        <section id="features" className="dp-section">
          <div className="dp-section-hdr">
            <span className="dp-section-kicker">Security First</span>
            <h2 className="dp-section-title">Zero-compromise VPN protection</h2>
            <p className="dp-section-subtitle">
              Engineered for speed, privacy, and seamless cross-platform connectivity.
            </p>
          </div>

          <div className="dp-client-benefit-grid">
            <div className="dp-feature-card">
              <div className="dp-feature-icon-wrapper">
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h4>WireGuard® Core</h4>
              <p>
                Routing your traffic through the most advanced, lightweight, and secure VPN tunnel
                protocol available.
              </p>
            </div>

            <div className="dp-feature-card">
              <div className="dp-feature-icon-wrapper">
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <h4>RAM-Only Zero Logs</h4>
              <p>
                Our control plane and VPN nodes operate strictly in-memory. No logs, no tracking,
                complete anonymity.
              </p>
            </div>

            <div className="dp-feature-card">
              <div className="dp-feature-icon-wrapper">
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
              </div>
              <h4>Global Edge Mesh</h4>
              <p>
                Connect through high-capacity edge nodes in Germany, UK, US, and Australia with
                dynamic load-balancing.
              </p>
            </div>

            <div className="dp-feature-card">
              <div className="dp-feature-icon-wrapper">
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
              </div>
              <h4>Instant Device Setup</h4>
              <p>
                Generate profiles and QR codes immediately. Load configurations into iOS, Android,
                macOS, or Windows.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="setup" className="dp-section">
          <div className="dp-client-setup">
            <div className="dp-client-setup-copy">
              <span className="dp-section-kicker">Simple Configuration</span>
              <h2 className="dp-section-title">Get protected in 3 simple steps</h2>
              <p className="dp-section-subtitle">
                Setting up Dei Patrous takes less than a minute. No complex networking knowledge
                required.
              </p>
            </div>
            <div className="dp-client-step-list">
              <div className="dp-client-step">
                <span>1</span>
                <div>
                  <h5>Access the Portal</h5>
                  <p>
                    Sign in using your account credentials to access your secure personal dashboard.
                  </p>
                </div>
              </div>
              <div className="dp-client-step">
                <span>2</span>
                <div>
                  <h5>Choose a Location</h5>
                  <p>
                    Select your desired server node from our list of active high-performance global
                    locations.
                  </p>
                </div>
              </div>
              <div className="dp-client-step">
                <span>3</span>
                <div>
                  <h5>Import Config & Connect</h5>
                  <p>
                    Download the config file or scan the QR code to connect instantly via your
                    WireGuard app.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion Section */}
        <section id="faq" className="dp-section">
          <div className="dp-section-hdr">
            <span className="dp-section-kicker">Support</span>
            <h2 className="dp-section-title">Frequently Asked Questions</h2>
            <p className="dp-section-subtitle">
              Everything you need to know about Dei Patrous VPN network access.
            </p>
          </div>

          <div className="dp-client-faq">
            <div className="dp-faq-list">
              {[
                {
                  q: "What is Dei Patrous?",
                  a: "Dei Patrous is a modern, lightweight control plane for WireGuard VPN configurations. It lets you manage your access profiles, view real-time node stats, and generate device configurations in seconds.",
                },
                {
                  q: "Which operating systems are supported?",
                  a: "Dei Patrous works anywhere the official WireGuard client runs. This includes macOS, Windows, Linux, Android, iOS, iPadOS, and many routers.",
                },
                {
                  q: "Is Dei Patrous a zero-logs service?",
                  a: "Yes. Our server nodes use memory-only profiles. We do not inspect, log, or store your browsing traffic, destination IPs, DNS queries, or payload contents.",
                },
                {
                  q: "How do I download profiles?",
                  a: "Once signed in to the Client Portal, navigate to the Devices tab, click 'Create Profile', choose a location, and click download. You can also scan the QR code directly from your mobile device.",
                },
              ].map((item, idx) => (
                <div
                  key={item.q}
                  className={`dp-faq-item ${activeFaqIndex === idx ? "active" : ""}`}
                >
                  <button
                    type="button"
                    className="dp-faq-trigger"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={activeFaqIndex === idx}
                  >
                    <span className="dp-faq-title">{item.q}</span>
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      className="dp-faq-icon"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <div className="dp-faq-content">
                    <p>{item.a}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="dp-client-final">
          <h2>Ready to secure your connection?</h2>
          <p>
            Sign in to your client dashboard, generate a profile, and establish a private WireGuard
            tunnel today.
          </p>
          <Link href="/sign-in" className="dp-btn dp-btn-primary">
            Open Portal
            <ArrowIcon />
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="dp-client-footer">
        <div className="dp-client-footer-inner">
          <div className="dp-footer-top">
            <Link href="/" className="dp-footer-brand">
              <BrandMark size={16} />
              <span>{BRAND_NAME}</span>
            </Link>
            <div className="dp-footer-links">
              <a href="#features" className="dp-footer-link">
                Features
              </a>
              <a href="#setup" className="dp-footer-link">
                How It Works
              </a>
              <a href="#faq" className="dp-footer-link">
                FAQ
              </a>
            </div>
          </div>
          <div className="dp-footer-bottom">
            <span>
              &copy; {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
            </span>
            <span>
              <span className="dp-ticker-dot green" />
              All VPN nodes operational
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
