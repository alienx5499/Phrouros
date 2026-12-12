import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page itself is a client component, so its canonical link lives here.
export const metadata: Metadata = { alternates: { canonical: "/decrypt" } };

export default function DecryptLayout({ children }: { children: ReactNode }) {
  return children;
}
