import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Bereits besuchte Seiten 30 s lang im Browser behalten: Tab-Wechsel fühlen sich sofort an.
    // Änderungen über Formulare (Server Actions) leeren diesen Zwischenspeicher automatisch.
    staleTimes: { dynamic: 30 },
  },
};

export default nextConfig;
