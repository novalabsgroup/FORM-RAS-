import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // AVIF first: the logo and posters come out a third smaller than WebP
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
