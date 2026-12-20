import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "finie",
    short_name: "finie",
    description: "Track your wealth in any currency, understand markets and plan your goals.",
    start_url: "/",
    display: "standalone",
    background_color: "#07090c",
    theme_color: "#07090c",
    categories: ["finance", "education"],
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
    shortcuts: [
      { name: "Ask the companion", url: "/companion" },
      { name: "Wealth", url: "/wealth" },
      { name: "Goals", url: "/goals" },
    ],
  };
}
