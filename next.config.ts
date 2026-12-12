import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Pages are DB-backed and per-request; cacheComponents (scaffold default) is intentionally off.
  poweredByHeader: false,
  outputFileTracingIncludes: { "/**": ["./showcase/hub.db"] },
  async redirects() {
    return ["realestate", "property", "estate"].map((word) => ({ source: `/${word}`, destination: "/real-estate", permanent: false }));
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
    ] }];
  },
};
export default nextConfig;
