import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pádel Mahonia",
    short_name: "Pádel Mahonia",
    id: "/",
    scope: "/",
    description: "Reserva de la pista de pádel de la comunidad Mahonia",
    orientation: "portrait",
    start_url: "/",
    display: "standalone",
    background_color: "#0d6b5c",
    theme_color: "#0d6b5c",
    lang: "es",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
