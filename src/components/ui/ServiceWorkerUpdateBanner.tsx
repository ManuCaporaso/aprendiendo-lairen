"use client";

import { useEffect, useState } from "react";

/**
 * Aviso discreto cuando un Service Worker nuevo tomó el control
 * (evento `controllerchange`). No recarga automáticamente para no
 * interrumpir la partida: el usuario decide con "Actualizar".
 * El estado de la partida vive en localStorage, así que recargar
 * no pierde vidas, turnos ni el conteo del reloj.
 */
export function ServiceWorkerUpdateBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const onControllerChange = () => setVisible(true);
    const registration = navigator.serviceWorker;
    registration.addEventListener("controllerchange", onControllerChange);

    // También detecta un SW esperando (cuando skipWaiting no está activo).
    const checkWaiting = async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) setVisible(true);
      } catch {
        // Registro no disponible: el listener de controllerchange alcanza.
      }
    };
    void checkWaiting();

    return () => registration.removeEventListener("controllerchange", onControllerChange);
  }, []);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-[calc(64px+var(--safe-bottom))] left-0 right-0 z-[120] px-4"
      role="status"
      aria-label="Actualización disponible"
    >
      <div className="surface-elevated mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-grimoire">
        <p className="text-sm text-parchment">
          Hay una <strong>nueva versión</strong> disponible.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="shrink-0 rounded-lg border border-gold bg-gold/15 px-3 py-1.5 text-xs font-bold text-gold-bright transition-colors hover:bg-gold/25"
        >
          Actualizar
        </button>
      </div>
    </div>
  );
}
