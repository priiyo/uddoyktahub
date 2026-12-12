import type { Metadata, Viewport } from "next";
import { Tiro_Bangla } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

/**
 * Site-wide Bangla face. Self-hosted by next/font at build; not preloaded so EN visitors don't pay for it.
 * Only the Bengali subset is preloaded; globals.css lists Inter first so Latin text keeps Inter. Tiro Bangla ships one weight (400 + italic); bold is synthesised.
 */
const bangla = Tiro_Bangla({
  subsets: ["bengali"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
  variable: "--font-bn",
});

export const metadata: Metadata = {
  title: { default: "UddoyktaHub Bangladesh · DEMO prototype", template: "%s · UddoyktaHub DEMO" },
  description: "Learn → Build → Launch → Earn → Scale. Interactive DEMO prototype with simulated data and services.",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#123F35", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={bangla.variable} suppressHydrationWarning>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-ink-900 focus:px-3 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
