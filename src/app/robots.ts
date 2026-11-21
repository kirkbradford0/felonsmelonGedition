import type { MetadataRoute } from "next";

// Public marketing/user path only. Personal workspaces and anything behind
// auth stay out of the index on purpose.
const DISALLOW = [
  "/investors",
  "/invest",
  "/partner",
  "/partner/access",
  "/dashboard",
  "/app",
  "/admin",
  "/api",
  "/record-context",
  "/my-profile",
  "/portal",
  "/employment",
  "/consent",
  "/checkin",
];

const BASE = "https://www.felonsmelon.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: DISALLOW,
    },
    sitemap: `${BASE}/sitemap.xml`,
  };
}