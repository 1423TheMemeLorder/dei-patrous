export const dynamic = "force-dynamic";

type VpnNode = {
  agentVersion: string;
  availableSlots: number;
  city: string;
  connectedClients: number;
  countryCode: string;
  countryName: string;
  id: string;
  lastSeenAt: string;
  publicIp: string;
  status: "online" | "stale";
};

async function getVpnNodes(): Promise<VpnNode[]> {
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:4000";

  try {
    const response = await fetch(`${apiBaseUrl}/vpn/nodes`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as { nodes: VpnNode[] };
    return payload.nodes;
  } catch {
    return [];
  }
}

export default async function DashboardPage() {
  const vpnNodes = await getVpnNodes();

  return (
    <main className="panel dashboard-shell">
      <section className="page-header">
        <span className="eyebrow">Back office</span>
        <h1>Operator dashboard</h1>
        <p>
          The first version should answer three questions quickly: who paid, who can connect, and
          which node or IP inventory still has room. Country servers become visible here as soon as
          the node agent enrolls and starts heartbeating.
        </p>
      </section>

      <section className="card">
        <div className="section-header">
          <div>
            <h2>Bootstrap a new node</h2>
            <p>
              Download a one-time installer that prepares a new country server, installs WireGuard,
              locks down permissions, and enrolls the node into the control plane.
            </p>
          </div>
        </div>

        <form action="/api/node-installer" className="form-grid" method="get">
          <div className="inline-fields">
            <div className="field">
              <label htmlFor="countryCode">Country code</label>
              <input defaultValue="DE" id="countryCode" name="countryCode" required />
            </div>
            <div className="field">
              <label htmlFor="countryName">Country name</label>
              <input defaultValue="Germany" id="countryName" name="countryName" required />
            </div>
            <div className="field">
              <label htmlFor="city">City</label>
              <input defaultValue="Frankfurt" id="city" name="city" required />
            </div>
            <div className="field">
              <label htmlFor="label">Label</label>
              <input defaultValue="Germany bootstrap node" id="label" name="label" required />
            </div>
          </div>
          <button className="button primary" type="submit">
            Download node bootstrap script
          </button>
        </form>
      </section>

      <section className="metrics-grid">
        <article className="metric">
          <h2>Active clients</h2>
          <strong>72</strong>
          <p>Customers with an enabled entitlement and at least one assigned region.</p>
        </article>
        <article className="metric">
          <h2>Pending invoices</h2>
          <strong>14</strong>
          <p>Bitcoin invoices awaiting chain confirmation or webhook reconciliation.</p>
        </article>
        <article className="metric">
          <h2>Available exit IPs</h2>
          <strong>184</strong>
          <p>IPs currently unassigned across gateway pools for new customers.</p>
        </article>
      </section>

      <section className="card">
        <h2>VPN node inventory</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Region</th>
              <th>Public IP</th>
              <th>Status</th>
              <th>Clients</th>
              <th>Free slots</th>
            </tr>
          </thead>
          <tbody>
            {vpnNodes.map((node) => (
              <tr key={node.id}>
                <td>
                  {node.city}, {node.countryName}
                </td>
                <td>{node.publicIp}</td>
                <td>
                  <span className="status">{node.status}</span>
                </td>
                <td>{node.connectedClients}</td>
                <td>{node.availableSlots}</td>
              </tr>
            ))}
            {vpnNodes.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  No live nodes yet. Create an enrollment token in the API, run the node-agent
                  installer on a country server, and it will appear here.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </main>
  );
}
