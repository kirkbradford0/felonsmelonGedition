import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["mammoth", "pdf-parse", "pdfkit"],
  outputFileTracingIncludes: {
    "/api/support-packet/pdf": ["./node_modules/pdfkit/js/data/*.afm"],
  },
  webpack(config) {
    config.module.rules.push({
      enforce: "post",
      resourceQuery: /__next_metadata_route__/,
      loader: path.resolve(__dirname, "scripts/metadata-path-escape-loader.js"),
    });
    return config;
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "felonsmelon.com",
          },
        ],
        destination: "https://www.felonsmelon.com/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
