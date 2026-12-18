import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // let phones/tablets on the same Wi-Fi load dev assets + hot reload
  allowedDevOrigins: ["192.168.1.198", "192.168.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
