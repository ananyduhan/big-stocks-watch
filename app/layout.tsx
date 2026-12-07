import type { Metadata, Viewport } from "next";
import "@fontsource-variable/libre-franklin";
import "./globals.css";

export const metadata: Metadata = {
  title: "Big Stocks Watch",
  description: "Heatmap, charts and the news that matters for 12 big US stocks.",
  appleWebApp: { capable: true, title: "Big Stocks", statusBarStyle: "black-translucent" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffe3dc" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1512" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body>{children}</body>
    </html>
  );
}
