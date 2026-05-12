import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Dei Patrous VPN",
  description: "Customer and operator control plane for a VPN provider.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <header className="nav">
            <Link className="brand" href="/">
              Dei Patrous VPN
            </Link>
            <nav className="nav-links">
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/sign-in">Sign in</Link>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
