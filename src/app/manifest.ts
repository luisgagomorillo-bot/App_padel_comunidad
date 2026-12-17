import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mahonia Comunidad",
    short_name: "Mahonia",
    id: "/",
    scope: "/",
    description:
      "Reservas de la pista de pádel y la sala de la comunidad Mahonia",
    orientation: "portrait",
    start_url: "/",
    display: "standalone",
    background_color: "#02172d",
    theme_color: "#02172d",
    lang: "es",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
