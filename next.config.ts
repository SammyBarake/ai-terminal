import type { NextConfig } from "next";

// Stack A from the integration report: the dashboard is fully static.
// Data is read from ./data/*.json at build time, so no runtime cache,
// database or Vercel function budget is needed.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
