import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "linear-gradient(180deg, #18181b 0%, #050505 100%)",
          color: "#f8fafc",
          display: "flex",
          fontSize: 78,
          fontStyle: "normal",
          fontWeight: 800,
          height: "100%",
          justifyContent: "center",
          position: "relative",
          width: "100%",
        }}
      >
        <div
          style={{
            border: "6px solid rgba(249, 115, 22, 0.35)",
            borderRadius: 36,
            display: "flex",
            flexDirection: "column",
            gap: 6,
            padding: "26px 28px",
          }}
        >
          <div style={{ color: "#00ff41", fontSize: 34, letterSpacing: 8 }}>FM</div>
          <div style={{ fontSize: 24, letterSpacing: 2 }}>PROOF</div>
        </div>
      </div>
    ),
    size,
  );
}
