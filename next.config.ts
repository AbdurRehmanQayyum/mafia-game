import type { NextConfig } from "next";

// Static export is a hard requirement. Cache Components and Partial Prefetching
// (on by default in new scaffolds) are not supported with `output: "export"`.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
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
