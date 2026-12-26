import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import path from "node:path";
import fs from "node:fs";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname),
};

// Las páginas se precachean explícitamente: Serwist solo cachea por defecto los
// assets con hash. Los datos de /cartas viajan dentro del chunk de la ruta
// (import estático de src/data/cartas.json), que también queda precacheado.
// La revisión se deriva de la versión del package.json, así cada release
// genera entradas nuevas (y el SW puede detectar/actualizar el caché).
const packageJson = JSON.parse(
  fs.readFileSync(path.join(__dirname, "package.json"), "utf8")
) as { version: string };
const PRECACHE_REVISION = `lairen-v${packageJson.version}`;

const withSerwist = withSerwistInit({
  swSrc: "src/sw.ts",
  swDest: "public/sw.js",
  additionalPrecacheEntries: [
    { url: "/offline", revision: PRECACHE_REVISION },
    { url: "/", revision: PRECACHE_REVISION },
    { url: "/cartas", revision: PRECACHE_REVISION },
    { url: "/reglas", revision: PRECACHE_REVISION },
    { url: "/herramientas", revision: PRECACHE_REVISION },
  ],
  disable: process.env.NODE_ENV === "development",
});

export default withSerwist(nextConfig);
