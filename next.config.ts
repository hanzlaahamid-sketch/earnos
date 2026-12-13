import type { NextConfig } from "next";

// Only this site, Google's sign-in, the picture service and the video players may run or be embedded.
// Next.js writes small inline scripts, so 'unsafe-inline' stays; development also needs eval.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"} https://accounts.google.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob: https://accounts.google.com https://aihorde.net http://localhost:47831" + (process.env.NODE_ENV === "production" ? "" : " ws:"),
  "frame-src https://accounts.google.com https://www.youtube-nocookie.com https://player.vimeo.com https://sketchfab.com",
  "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Pages are DB-backed and per-request; cacheComponents (scaffold default) is intentionally off.
  poweredByHeader: false,
  // without this every picture is re-compressed at 75, which shows on the large ones
  images: { qualities: [75, 90] },
  outputFileTracingIncludes: { "/**": ["./showcase/hub.db"] },
  async redirects() {
    // the guides had one country in their addresses; the old ones still arrive
    const moved = [["how-to-bid-on-a-ppra-tender", "how-to-bid-on-a-government-tender"], ["best-way-to-find-tenders-in-pakistan", "best-way-to-find-government-tenders"], ["how-to-keep-udhaar-khata-for-your-shop", "how-to-track-customer-credit-for-your-shop"]];
    return [...["realestate", "property", "estate"].map((word) => ({ source: `/${word}`, destination: "/real-estate", permanent: false })), ...moved.map(([from, to]) => ({ source: `/guides/${from}`, destination: `/guides/${to}`, permanent: true }))];
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: csp },
      { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()" },
    ] }];
  },
};
export default nextConfig;
