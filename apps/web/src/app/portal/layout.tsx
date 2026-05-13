import Link from "next/link";

import { requireSession } from "../_lib/auth";
import SignOutButton from "../components/SignOutButton";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("customer", "/portal");

  return (
    <div className="shell">
      <header className="nav">
        <Link className="brand" href="/portal">
          <span className="brand-dot">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5" />
              <line x1="12" y1="2" x2="12" y2="22" />
              <line x1="2" y1="8.5" x2="22" y2="8.5" />
            </svg>
          </span>
          Dei Patrous
        </Link>
        <nav className="nav-links">
          <Link href="/portal">Portal</Link>
          <span className="nav-user">{session.account.name}</span>
          <SignOutButton className="button">Sign out</SignOutButton>
        </nav>
      </header>
      {children}
    </div>
  );
}
