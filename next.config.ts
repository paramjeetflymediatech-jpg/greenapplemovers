import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  htmlLimitedBots: /.*/,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      fallback: [
        {
          source: "/assets/images/:path*",
          destination: "/api/media/:path*",
        },
      ],
    };
  },
  async redirects() {
    return [
      {
        source: "/office-relocation",
        destination: "/office-relocations",
        permanent: true,
      },
      {
        source: "/business-relocation",
        destination: "/",
        permanent: true,
      },
      {
        source: "/furniture-delivery",
        destination: "/furniture-transportation",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
