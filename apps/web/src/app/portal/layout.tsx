import Link from "next/link";

import { requireSession } from "../_lib/auth";
import SignOutButton from "../components/SignOutButton";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("customer", "/portal");

  return (
    <div className="shell">
      <header className="nav">
        <Link className="brand" href="/portal">
          Dei Patrous VPN
        </Link>
        <nav className="nav-links">
          <Link href="/portal">Portal</Link>
          <span className="nav-links a">{session.account.name}</span>
          <SignOutButton className="button">Sign out</SignOutButton>
        </nav>
      </header>
      {children}
    </div>
  );
}