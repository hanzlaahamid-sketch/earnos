import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0a0b" }}>
      <svg width="130" height="130" viewBox="0 0 48 48"><path d="M24 4l18 10.2L24 24.4 6 14.2z" fill="#f4f4f5" /><path d="M6 14.2l18 10.2V44L6 33.8z" fill="#8b8c94" /><path d="M42 14.2L24 24.4V44l18-10.2z" fill="#45464d" /></svg>
    </div>, size);
}
