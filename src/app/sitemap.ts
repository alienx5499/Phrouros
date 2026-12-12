import type { MetadataRoute } from "next";
import { SITE_URL } from "@/ui/siteUrl";

const PAGES = ["", "/check", "/paid", "/decrypt", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: `${SITE_URL}${path}` }));
}
