import type { Metadata } from "next";

export const metadata: Metadata = { title: "Landing v2 (preview)", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
