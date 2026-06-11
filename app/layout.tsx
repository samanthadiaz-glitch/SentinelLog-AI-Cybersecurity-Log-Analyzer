import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Listwise AI",
  description: "Generate marketplace listings from product details and photos."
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
