import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Dei Patrous VPN",
  description: "Customer and operator control plane for a VPN provider.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
