/// <reference lib="webworker" />

import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { NetworkFirst, Serwist } from "serwist";
import type { RuntimeCaching } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

/**
 * Estrategia de red primero para el mismo origen (HTML/JS/CSS que no estén
 * precacheados): se consulta la red primero y la caché se usa como
 * respaldo cuando no hay conexión.
 */
const runtimeCaching: RuntimeCaching[] = [
  {
    matcher: ({ request, url }) =>
      url.origin === self.location.origin && request.method === "GET",
    handler: new NetworkFirst({ cacheName: "lairen-runtime" }),
  },
  // Reglas por defecto para assets externos (fuentes, imágenes, etc.).
  ...defaultCache,
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    // En el activate se eliminan los cachés de versiones anteriores.
    cleanupOutdatedCaches: true,
  },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching,
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
  // Versiona el nombre de las cachés (precache/runtime) para poder
  // identificar y limpiar las de versiones anteriores.
  cacheId: "lairen",
});

serwist.addEventListeners();
