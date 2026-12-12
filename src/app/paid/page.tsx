import type { Metadata } from "next";
import "../rescue-scene.css";
import "../results.css";
import "../paid.css";
import { PaidWorkspace } from "@/ui/PaidWorkspace";

export const metadata: Metadata = { alternates: { canonical: "/paid" } };

export default function PaidPage() {
  return <PaidWorkspace />;
}
