import type { Metadata } from "next";
import { HomeWorkspace } from "@/ui/HomeWorkspace";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return <HomeWorkspace />;
}
