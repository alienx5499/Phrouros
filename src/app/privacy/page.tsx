import type { Metadata } from "next";
import "../pages.css";
import { PrivacyView } from "@/ui/PrivacyView";

export const metadata: Metadata = { alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return <PrivacyView />;
}
