import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  allowedDevOrigins: [
    "27.147.132.236",
    "27.147.132.237",
    "10.100.17.125",
    "72.60.195.118",
    "localhost",
  ]

};


export default nextConfig;
