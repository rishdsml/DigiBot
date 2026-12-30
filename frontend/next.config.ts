import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Lets other devices on the local Wi-Fi open the dev server (this computer's LAN address)
  allowedDevOrigins: ["192.168.29.40"],
  // Site map: / (landing) · /signup · /dashboard · /dashboard/help. The addresses used before 24 Dec 2026
  // still land in the right place (query strings carry over). Temporary (307) until the site is launched.
  async redirects() {
    return [
      { source: "/v2/landing", destination: "/", permanent: false },
      { source: "/v2/signup", destination: "/signup", permanent: false },
      { source: "/onboarding", destination: "/signup", permanent: false },
      { source: "/v2/help", destination: "/dashboard/help", permanent: false },
      { source: "/v2/campaigns", destination: "/dashboard", permanent: false },
      { source: "/v2", destination: "/dashboard", permanent: false },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
