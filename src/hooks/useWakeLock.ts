"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

interface ScreenWakeLock {
  request: (type: "screen") => Promise<WakeLockSentinelLike>;
}

type WakeLockNavigator = Navigator & { wakeLock?: ScreenWakeLock };

/**
 * Mantiene la pantalla encendida mientras hay una partida activa.
 * La Screen Wake Lock API se libera al ocultar la pestaña y se re-solicita
 * al volver, porque el navegador la revoca automáticamente en segundo plano.
 */
export function useWakeLock(enabled: boolean) {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  const release = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (!sentinel || sentinel.released) {
      setActive(false);
      return;
    }
    try {
      await sentinel.release();
    } catch {
      // El navegador pudo haberla liberado ya.
    }
    setActive(false);
  }, []);

  const request = useCallback(async () => {
    const nav = navigator as WakeLockNavigator;
    if (!nav.wakeLock || sentinelRef.current && !sentinelRef.current.released) {
      return;
    }
    try {
      const sentinel = await nav.wakeLock.request("screen");
      sentinelRef.current = sentinel;
      setActive(true);
    } catch {
      setActive(false);
    }
  }, []);

  useEffect(() => {
    setSupported(typeof navigator !== "undefined" && "wakeLock" in navigator);
    if (!enabled) {
      void release();
      return;
    }
    void request();

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void request();
      } else {
        void release();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      void release();
    };
  }, [enabled, request, release]);

  return { supported, active, request, release };
}
