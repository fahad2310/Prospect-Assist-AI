import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The synthetic dataset lives in public/data and is read from disk at runtime by the
  // dynamic routes. Ensure Vercel traces those files into the serverless functions.
  outputFileTracingIncludes: {
    "/prospect/[id]": ["./public/data/**"],
    "/api/pitch": ["./public/data/**"],
    "/dashboard": ["./public/data/**"],
    "/analytics": ["./public/data/**"],
    "/": ["./public/data/**"],
  },
};

export default nextConfig;
