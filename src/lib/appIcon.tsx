import { ImageResponse } from "next/og";

/** App-Icon „PUT“ als PNG in beliebiger Größe (für Homescreen, PWA und Browser-Tab). */
export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2563eb",
          color: "white",
          fontSize: size * 0.34,
          fontWeight: 700,
          letterSpacing: -size * 0.01,
          fontFamily: "sans-serif",
        }}
      >
        PUT
      </div>
    ),
    { width: size, height: size },
  );
}
