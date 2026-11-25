import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // Her rota klasör/index.html olarak çıkar; sıradan statik sunucularda da çalışır.
  trailingSlash: true,
};

export default nextConfig;
