import { ImageResponse } from "next/og";

export const alt = "Poklady Šumavy — Interaktivní mapa, zaniklé obce a lokální výrobci";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "linear-gradient(135deg, #163d26 0%, #1e5233 52%, #2d6f49 100%)",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontSize: 24,
          fontWeight: 600,
          color: "#d4ebd9",
        }}
      >
        <span
          style={{
            width: 14,
            height: 14,
            borderRadius: 999,
            background: "#e4a84b",
            display: "flex",
          }}
        />
        <span>Šumava & Böhmerwald · 1836–2026</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.02em" }}>
          Poklady Šumavy
        </div>
        <div style={{ fontSize: 30, lineHeight: 1.38, color: "#e3f2e7", maxWidth: 960 }}>
          Interaktivní mapa, zaniklé obce, historické mapy a lokální výrobci ze Šumavy.
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid rgba(255,255,255,0.22)",
          paddingTop: 24,
          fontSize: 22,
          color: "#c8e3cf",
        }}
      >
        <span>Atlas · Zaniklé obce · Lokální produkty · Souvislosti</span>
        <span style={{ fontWeight: 700, color: "#ffffff" }}>poklady-sumavy.vercel.app</span>
      </div>
    </div>,
    { ...size },
  );
}
