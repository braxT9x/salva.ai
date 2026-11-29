import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Salva Aí",
    short_name: "Salva Aí",
    description: "Tudo o que você salvou, num lugar só.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f2f7",
    theme_color: "#e8572a",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
