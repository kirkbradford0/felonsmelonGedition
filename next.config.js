const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: __dirname,
  compress: true,
  poweredByHeader: false,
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
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
