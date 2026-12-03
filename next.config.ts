import type { NextConfig } from "next";
import IMAGE_VARIANTS from "./src/constants/image-variants.json";

// Set on GitHub Pages builds, where the site lives under /<repository>.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  // No image server in a static export: `next/image` picks, in its srcset,
  // among copies of each image made beforehand at these widths
  // (`image-variants.mjs`, `src/lib/image-loader.ts`).
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    imageSizes: IMAGE_VARIANTS.widths.filter((width) => width < 640),
    deviceSizes: IMAGE_VARIANTS.widths.filter((width) => width >= 640),
  },
  agentRules: false,
  experimental: {
    agentUpgrade: "security",
  },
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
