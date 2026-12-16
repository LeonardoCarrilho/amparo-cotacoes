import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_URL_DO_SITE ?? "http://localhost:3000";
  return [{ url: `${site}/`, changeFrequency: "monthly", priority: 1 }];
}
