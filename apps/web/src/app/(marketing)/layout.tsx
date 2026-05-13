import Link from "next/link";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="nav">
        <Link className="brand" href="/">
          Dei Patrous VPN
        </Link>
        <nav className="nav-links">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/portal">Portal</Link>
          <Link href="/sign-in">Sign in</Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
