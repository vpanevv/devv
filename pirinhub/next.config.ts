import type { NextConfig } from "next";
const config: NextConfig = {
  // Netlify sets NETLIFY at build time. Carry only the platform flag into functions.
  env: { RAZLOG_NETLIFY_BUILD: process.env.NETLIFY === "true" ? "1" : "0" },
  devIndicators: false,
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/@electric-sql/pglite/**/*",
      "./.preview/**/*",
      "./scripts/*.sql",
    ],
  },
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "sharp"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
export default config;
