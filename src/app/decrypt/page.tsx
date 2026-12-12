"use client";

import "../results.css";
import "../pages.css";
import { DecryptPanel } from "@/ui/DecryptPanel";
import { SiteShell } from "@/ui/SiteShell";

// Server-rendered so the form holds its space; the share in the # part is
// read on the client only.
export default function DecryptPage() {
  return (
    <SiteShell variant="share">
      <DecryptPanel />
    </SiteShell>
  );
}
