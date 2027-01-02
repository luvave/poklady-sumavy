import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Poklady Šumavy",
    short_name: "Poklady Šumavy",
    description:
      "Interaktivní mapa Šumavy, zaniklé obce, historické mapy, souvislosti a lokální výrobci.",
    start_url: "/cs",
    display: "standalone",
    background_color: "#f4f7f5",
    theme_color: "#1e5233",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
