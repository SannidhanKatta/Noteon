import { ImageResponse } from "next/og";
export const alt = "Noteon: notes inside notes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffe24a", padding: 70, color: "#17181a" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 520 }}><div style={{ fontSize: 44 }}>Noteon</div><div style={{ fontSize: 112, lineHeight: 0.98, letterSpacing: -4, display: "flex" }}>Notes inside notes</div></div>
      <div style={{ display: "flex", flex: 1, background: "#17181a", borderRadius: 36, padding: "150px 0 0 150px", marginLeft: 30 }}><div style={{ display: "flex", flex: 1, background: "#fff", borderRadius: "28px 0 36px 0", padding: "90px 0 0 90px" }}><div style={{ display: "flex", flex: 1, background: "#ffe24a", borderRadius: "20px 0 36px 0" }} /></div></div>
    </div>, size);
}
