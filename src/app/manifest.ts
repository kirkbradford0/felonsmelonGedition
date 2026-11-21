import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Felon Melon",
    short_name: "Felon Melon",
    description:
      "Build proof of progress, create support packets, and keep momentum moving.",
    start_url: "/intro",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    orientation: "portrait",
    icons: [
      {
        src: "/fm-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    categories: ["productivity", "lifestyle", "utilities"],
  };
}
