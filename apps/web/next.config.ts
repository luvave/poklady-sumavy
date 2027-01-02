import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@poklady/ui", "@poklady/api-client"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "thumb.wikimedia.org",
      },
    ],
  },
};

export default nextConfig;
