import Link from "next/link";

const highlights = [
  {
    title: "Clients and access",
    body: "Track sign-ins, subscription state, assigned regions, and active devices from a single control surface.",
  },
  {
    title: "Bitcoin billing",
    body: "Design the payment layer around BTCPay Server so invoices, webhooks, and reconciliation stay under your control.",
  },
  {
    title: "VPN inventory",
    body: "Model gateways, exit IP pools, and client entitlements before you automate provisioning across nodes.",
  },
];

const stackCards = [
  { label: "Dashboard", detail: "Next.js App Router with TypeScript" },
  { label: "API", detail: "Fastify for auth, billing, and inventory" },
  { label: "State", detail: "Postgres for records and Redis for sessions" },
];

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div className="panel hero-copy">
          <span className="eyebrow">VPN control plane scaffold</span>
          <h1>Build the provider, not just the landing page.</h1>
          <p>
            This starter focuses on the systems you will actually need: customer identity,
            subscription status, Bitcoin settlement hooks, and the inventory view for VPN nodes and
            IP assignments.
          </p>
          <div className="hero-actions">
            <Link className="button primary" href="/dashboard">
              Open dashboard
            </Link>
            <Link className="button" href="/sign-in">
              Review sign-in flow
            </Link>
          </div>
        </div>

        <aside className="panel hero-stack">
          {stackCards.map((card) => (
            <div className="stack-card" key={card.label}>
              <h2>{card.label}</h2>
              <p>{card.detail}</p>
            </div>
          ))}
        </aside>
      </section>

      <section className="section-grid">
        {highlights.map((item) => (
          <article className="card" key={item.title}>
            <h2>{item.title}</h2>
            <p>{item.body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
