import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Big Stocks Watch",
    short_name: "Big Stocks",
    start_url: "/",
    display: "standalone",
    background_color: "#ffe3dc",
    theme_color: "#ffe3dc",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
