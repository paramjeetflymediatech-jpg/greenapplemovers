import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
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
