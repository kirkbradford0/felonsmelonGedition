import type { MetadataRoute } from "next";

const BASE = "https://www.felonsmelon.com";

// Public pages only. Anything behind auth or holding a personal narrative is
// deliberately absent, so a sitemap cannot leak a private surface.
const PUBLIC_ROUTES: Array<{ path: string; priority: number; changeFrequency: "weekly" | "monthly" }> = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/pricing", priority: 0.9, changeFrequency: "monthly" },
  { path: "/narrative", priority: 0.9, changeFrequency: "monthly" },
  { path: "/narrative/interview", priority: 0.9, changeFrequency: "monthly" },
  { path: "/letter", priority: 0.7, changeFrequency: "monthly" },
  { path: "/interview", priority: 0.6, changeFrequency: "monthly" },
  { path: "/just-left-prison", priority: 0.7, changeFrequency: "monthly" },
  { path: "/job-board", priority: 0.6, changeFrequency: "weekly" },
  { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PUBLIC_ROUTES.map((route) => ({
    url: `${BASE}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
