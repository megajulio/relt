import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  /**
   * ORDEN-79 · C2 y C8 — las dos páginas que leen el token del fragmento no
   * mandan `Referer`: el token no puede salir en la cabecera a ningún sitio.
   */
  async headers() {
    return [
      {
        source: "/verify-email",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        source: "/reset-password",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
};

export default nextConfig;
