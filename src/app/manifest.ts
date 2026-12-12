import type { MetadataRoute } from "next";

// Installs as a plain calculator: same name, colours and icon as the disguise screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Calculator",
    short_name: "Calculator",
    description: "Calculator",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
