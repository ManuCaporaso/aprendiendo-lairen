"use client";

import { useEffect } from "react";
import { useLocalStorage } from "./useLocalStorage";

export const ROUND_SECONDS = 35 * 60;
export const EXTRA_TURN_SECONDS = 10 * 60;

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Reloj de ronda de 35:00 con persistencia y extensión de 10 minutos extras. */
export function useRoundTimer() {
  // Duración configurada por el usuario (minutos/segundos personalizados).
  // Se persiste en localStorage: "lairen:timer:duration".
  const [duration, setDurationValue] = useLocalStorage<number>(
    "lairen:timer:duration",
    ROUND_SECONDS
  );
  const [remaining, setRemaining, hydratedRemaining] = useLocalStorage(
    "lairen:timer:remaining",
    ROUND_SECONDS
  );
  const [base, setBase] = useLocalStorage("lairen:timer:base", ROUND_SECONDS);
  const [running, setRunning] = useLocalStorage("lairen:timer:running", false);
  const [startedAt, setStartedAt] = useLocalStorage(
    "lairen:timer:startedAt",
    0
  );

  const current = () =>
    Math.max(0, Math.ceil(base - (Date.now() - startedAt) / 1000));

  useEffect(() => {
    if (!running || !hydratedRemaining || startedAt === 0) return;
    const update = () => {
      const next = Math.max(0, Math.ceil(base - (Date.now() - startedAt) / 1000));
      setRemaining(next);
      if (next <= 0) {
        setRunning(false);
        setStartedAt(0);
        setBase(0);
      }
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [running, hydratedRemaining, startedAt, base, setRemaining, setRunning, setStartedAt, setBase]);

  const toggle = () => {
    if (!hydratedRemaining) return;
    if (running) {
      setRemaining(current());
      setRunning(false);
      setStartedAt(0);
    } else {
      const nextBase = remaining > 0 ? remaining : duration;
      setBase(nextBase);
      setStartedAt(Date.now());
      setRunning(true);
    }
  };

  const reset = () => {
    setRunning(false);
    setStartedAt(0);
    setBase(duration);
    setRemaining(duration);
  };

  /**
   * Reinicia el reloj a la duración estándar de torneo (35:00) y persiste esa
   * duración como la activa. Se usa para el reinicio de partida, donde el reloj
   * siempre debe volver al tiempo reglamentario aunque el usuario haya elegido
   * una duración personalizada.
   */
  const resetToDefault = () => {
    setDuration(ROUND_SECONDS);
  };

  /**
   * Aplica una duración personalizada (en segundos), la persiste en
   * localStorage y reinicia el contador con ese tiempo. Si el reloj estaba
   * corriendo, se pausa y se reinicia con la nueva duración.
   */
  const setDuration = (seconds: number) => {
    const next = Math.max(1, Math.floor(seconds));
    setDurationValue(next);
    setBase(next);
    setRemaining(next);
    setStartedAt(0);
    setRunning(false);
  };

  const extend = (seconds: number) => {
    const nextBase = (running ? current() : remaining) + seconds;
    setBase(nextBase);
    setRemaining(nextBase);
    if (running) setStartedAt(Date.now());
  };

  return {
    remaining: running && hydratedRemaining ? current() : remaining,
    running: running && hydratedRemaining,
    hydrated: hydratedRemaining,
    finished: hydratedRemaining && remaining <= 0 && !running,
    duration,
    setDuration,
    toggle,
    reset,
    resetToDefault,
    extend,
  };
}
