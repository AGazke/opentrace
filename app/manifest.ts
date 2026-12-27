import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OpenTrace",
    short_name: "OpenTrace",
    description: "Produkt scannen und die Lieferkette sehen",
    lang: "de",
    start_url: "/",
    display: "standalone",
    background_color: "#ffd8ae",
    theme_color: "#ffd8ae",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
