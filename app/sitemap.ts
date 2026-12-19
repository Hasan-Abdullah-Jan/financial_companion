import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/welcome", "/", "/markets", "/goals", "/companion", "/legal"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === "/legal" ? "yearly" : "weekly",
    priority: path === "/welcome" ? 1 : 0.6,
  }));
}
