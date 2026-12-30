import type { Metadata } from "next";

// Crawlers must be able to read this directive on shared editor URLs too.
export const metadata: Metadata = { robots: { index: false } };

export default function EditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
