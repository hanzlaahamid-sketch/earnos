import { ImageResponse } from "next/og";

export const alt = "EarnOS: tenders, jobs, leads and business tools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Card() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 80, background: "linear-gradient(135deg,#1b1c20,#0a0a0b)", color: "#f2f2f3" }}>
      <div style={{ display: "flex", fontSize: 34, color: "#d6c197" }}>EarnOS</div>
      <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.1, marginTop: 16 }}>Find your next piece of work</div>
      <div style={{ display: "flex", fontSize: 32, color: "#a1a2a9", marginTop: 24 }}>Open tenders, remote jobs, leads and simple tools for your business</div>
    </div>, size);
}
