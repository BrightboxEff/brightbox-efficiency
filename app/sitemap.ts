import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

const PUBLIC_PAGES = [
  "", "/how-solar-works", "/monitor", "/monitor/demo", "/maintenance", "/survey", "/tutoring",
  "/about", "/contact", "/terms", "/resources", "/resources/bess-payback-guide",
  "/resources/commercial-solar-cost-uk", "/resources/reading-your-utility-bill",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map((path) => ({ url: `${BRAND.siteUrl}${path}` }));
}
