import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App 100% dinámica (login + reservas en tiempo real): sin prerender ni cache de componentes.
  cacheComponents: false,
  serverExternalPackages: ["@electric-sql/pglite"],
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
