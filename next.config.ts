import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Lets a preview build use its own folder so it never clashes with a running `next dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Room for large Luma guest exports.
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
};

export default nextConfig;
