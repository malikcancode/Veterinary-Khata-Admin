import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Veterinary Khata",
    short_name: "Vet Khata",
    description: "Animal records, farm activities and timely reminders.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f1f6f6",
    theme_color: "#0e4f54",
    icons: [
      {
        src: "/icons/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Quick add", url: "/quick-add" },
      { name: "Milk entry", url: "/milk" },
      { name: "Reminders", url: "/reminders" },
    ],
  };
}
