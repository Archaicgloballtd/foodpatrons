import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 90],
  },
  // One address for everyone. Both used to serve the site, so a sign-in on one
  // looked signed out on the other, and email links only work on www.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "foodpatrons.com" }],
        destination: "https://www.foodpatrons.com/:path*",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
