import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.178.21"],
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
