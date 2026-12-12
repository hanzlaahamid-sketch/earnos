import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EarnOS: tenders, jobs, leads and business tools", short_name: "EarnOS", start_url: "/", display: "standalone",
    background_color: "#ffffff", theme_color: "#ffffff",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/apple-icon", sizes: "180x180", type: "image/png" }],
    shortcuts: [{ name: "Open tenders", url: "/opportunities" }, { name: "Your business", url: "/business" }, { name: "Tools", url: "/tools" }],
  };
}
