import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  allowedDevOrigins: [
    "27.147.132.236",
    "172.20.10.2",
    "10.100.17.125",
    "localhost",
  ]

};


export default nextConfig;
