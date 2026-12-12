import { LoaderLantern } from "./LoaderLantern";
import { LOADER_SCRIPT } from "./loaderScript";

// Full-screen loader, first in <body> and visible by default so it is the first
// thing painted on every full page load. loaderScript.ts fades it out.
export function SiteLoader() {
  return (
    <div
      id="site-loader"
      className="site-loader"
      aria-hidden="true"
      suppressHydrationWarning
    >
      <LoaderLantern />
    </div>
  );
}

// Last in <body>, after the page markup it waits on.
export function SiteLoaderScript({ nonce }: { nonce?: string }) {
  return (
    <script
      nonce={nonce}
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: fixed script, nonce'd for the CSP
      dangerouslySetInnerHTML={{ __html: LOADER_SCRIPT }}
    />
  );
}
