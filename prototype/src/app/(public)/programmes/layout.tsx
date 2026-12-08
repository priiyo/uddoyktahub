import type { Metadata } from "next";

export const metadata: Metadata = { title: "Academy courses" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
