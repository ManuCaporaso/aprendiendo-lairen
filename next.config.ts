import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname),
};

const withSerwist = withSerwistInit({
  swSrc: "src/sw.ts",
  swDest: "public/sw.js",
  additionalPrecacheEntries: [{ url: "/offline", revision: "lairen-v1" }],
  disable: process.env.NODE_ENV === "development",
});

export default withSerwist(nextConfig);
