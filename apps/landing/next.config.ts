import type { NextConfig } from "next";
import path from "path";

/**
 * ORDEN-84 · parte A — `X-Robots-Tag: noindex, nofollow` en las páginas privadas
 * y de autenticación. No van en el `Disallow` de `robots.ts` a propósito: Google
 * tiene que poder entrar para leer esta cabecera.
 */
const NOINDEX = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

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
        source: "/dashboard/:path*",
        headers: NOINDEX,
      },
      {
        source: "/login",
        headers: NOINDEX,
      },
      {
        source: "/register",
        headers: NOINDEX,
      },
      {
        source: "/forgot-password",
        headers: NOINDEX,
      },
      {
        source: "/reset-password",
        headers: NOINDEX,
      },
      {
        source: "/verify-email",
        headers: NOINDEX,
      },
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
