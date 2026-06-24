import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SentinelLog AI",
  description: "Analyze firewall logs for brute force attempts, port scans, failed logins, and unusual traffic."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
