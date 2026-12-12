import type { Metadata } from "next";
import { CheckWorkspace } from "@/ui/CheckWorkspace";

export const metadata: Metadata = { alternates: { canonical: "/check" } };

export default function CheckPage() {
  return <CheckWorkspace />;
}
