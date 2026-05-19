"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { BRAND_NAME, BrandMark } from "../components/Brand";

const NAV = [
  {
    href: "/dashboard",
    label: "Overview",
    exact: true,
    icon: (
      <svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 7a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm7-7a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1V4zm0 7a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-3z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/clients",
    label: "Clients & Billing",
    icon: (
      <svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/vpn-nodes",
    label: "Nodes & IP Pools",
    icon: (
      <svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M2 5a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm14 1a1 1 0 11-2 0 1 1 0 012 0zM2 13a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2zm14 1a1 1 0 11-2 0 1 1 0 012 0z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  {
    href: "/dashboard/activity",
    label: "Activity",
    icon: (
      <svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11 4a1 1 0 10-2 0v4a1 1 0 102 0V7zm-3 1a1 1 0 10-2 0v3a1 1 0 102 0V8zM8 9a1 1 0 00-2 0v2a1 1 0 102 0V9z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
];

export default function DashboardNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    for (const item of NAV) {
      router.prefetch(item.href);
    }
    router.prefetch("/dashboard/profile");
    router.prefetch("/dashboard/settings");
  }, [router]);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.replace("/sign-in");
  }

  function isActive(href: string, exact?: boolean) {
    if (href === "/dashboard/clients" && pathname.startsWith("/dashboard/billing")) return true;
    if (href === "/dashboard/vpn-nodes" && pathname.startsWith("/dashboard/ip-pools")) return true;
    return exact ? pathname === href : pathname.startsWith(href);
  }

  return (
    <nav className="dash-nav" aria-label="Main navigation">
      <Link href="/dashboard" className="dash-nav-brand">
        <div className="dash-nav-logo">
          <BrandMark size={14} label={`${BRAND_NAME} logo`} />
        </div>
        <span className="dash-nav-name">{BRAND_NAME}</span>
      </Link>

      <div className="dash-nav-spacer" />

      <div className="dash-nav-links">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`dash-nav-link${isActive(item.href, item.exact) ? " active" : ""}`}
          >
            {item.icon}
            {item.label}
          </Link>
        ))}
      </div>

      <div className="dash-nav-sep" aria-hidden="true" />

      <div className="dash-nav-end">
        <Link
          href="/dashboard/profile"
          className={`nav-utility nav-icon-btn${isActive("/dashboard/profile") ? " active" : ""}`}
          title="Profile & security"
          aria-label="Profile"
        >
          <svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
              clipRule="evenodd"
            />
          </svg>
        </Link>
        <Link
          href="/dashboard/settings"
          className={`nav-utility nav-icon-btn${isActive("/dashboard/settings") ? " active" : ""}`}
          title="Platform settings"
          aria-label="Settings"
        >
          <svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M4 5a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1z" />
            <path d="M4 10a1 1 0 011-1h3a1 1 0 110 2H5a1 1 0 01-1-1z" />
            <path d="M12 10a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1z" />
            <path d="M4 15a1 1 0 011-1h6a1 1 0 110 2H5a1 1 0 01-1-1z" />
            <path d="M9 5a2 2 0 11-4 0 2 2 0 014 0z" />
            <path d="M15 10a2 2 0 11-4 0 2 2 0 014 0z" />
            <path d="M15 15a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </Link>
        <button
          type="button"
          className="nav-utility nav-utility--danger"
          onClick={handleSignOut}
          disabled={signingOut}
          title="Sign out"
        >
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"
              clipRule="evenodd"
            />
          </svg>
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </nav>
  );
}
