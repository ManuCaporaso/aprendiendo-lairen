"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Persistencia SSR-safe en localStorage.
 * Devuelve el valor por defecto durante el primer render (servidor e hidratación)
 * y carga el valor guardado justo después de montar, evitando desajustes de HTML.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): readonly [T, (value: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        setValue(JSON.parse(raw) as T);
      }
    } catch {
      // localStorage bloqueado o JSON corrupto: conservamos el valor por defecto.
    }
    setHydrated(true);
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Modo privado o cuota excedida: la app sigue funcionando en memoria.
    }
  }, [key, value, hydrated]);

  const set = useCallback((next: T | ((prev: T) => T)) => {
    setValue(next);
  }, []);

  return [value, set, hydrated] as const;
}
