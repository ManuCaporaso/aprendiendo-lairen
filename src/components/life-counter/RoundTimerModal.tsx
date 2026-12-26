"use client";

import { useState } from "react";
import { GiSandsOfTime } from "react-icons/gi";
import { Modal } from "@/components/ui/Modal";
import { formatClock } from "@/hooks/useRoundTimer";

interface RoundTimerModalProps {
  open: boolean;
  onClose: () => void;
  clock: string;
  running: boolean;
  finished: boolean;
  /** Duración configurada actual (en segundos). */
  duration: number;
  onSetDuration: (seconds: number) => void;
  onToggle: () => void;
  onReset: () => void;
  onExtendTen: () => void;
}

/** Botones rápidos de duración (en minutos). */
const QUICK_MINUTES = [5, 10, 30, 45, 50];

/**
 * Acepta "7" (minutos) o "1:30" (minutos:segundos).
 * Devuelve los segundos totales o null si el input es inválido.
 */
function parseDurationInput(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;
  if (/^\d+$/.test(value)) {
    const minutes = Number.parseInt(value, 10);
    return minutes > 0 ? minutes * 60 : null;
  }
  const match = value.match(/^(\d+)\s*:\s*(\d{1,2})$/);
  if (match) {
    const minutes = Number.parseInt(match[1], 10);
    const seconds = Number.parseInt(match[2], 10);
    if (minutes < 0 || seconds < 0 || seconds > 59) return null;
    return minutes * 60 + seconds;
  }
  return null;
}

export function RoundTimerModal({
  open,
  onClose,
  clock,
  running,
  finished,
  duration,
  onSetDuration,
  onToggle,
  onReset,
  onExtendTen,
}: RoundTimerModalProps) {
  const [custom, setCustom] = useState("");

  const applyCustom = () => {
    const seconds = parseDurationInput(custom);
    if (seconds !== null && seconds > 0) onSetDuration(seconds);
  };

  return (
    <Modal open={open} onClose={onClose} title="Reloj de ronda" eyebrow="35:00 estándar">
      <div className="flex flex-col items-center gap-4">
        <div
          className={`font-counter text-6xl font-bold tabular-nums ${
            finished ? "text-red-300" : "text-gold-bright text-gold-glow"
          }`}
        >
          {clock}
        </div>

        {finished && (
          <div className="flex w-full items-start gap-2 rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">
            <GiSandsOfTime size={20} className="mt-0.5 shrink-0" aria-hidden />
            <p>
              <strong className="block text-red-100">Tiempo cumplido.</strong>
              Según reglas de torneo: se juegan <strong>6 turnos adicionales</strong>{" "}
              (10 minutos extras) para definir la partida.
            </p>
          </div>
        )}

        {/* Selector de duración personalizable */}
        <div className="surface-elevated w-full rounded-2xl p-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-muted">
            Duración personalizada
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_MINUTES.map((minutes) => {
              const seconds = minutes * 60;
              const active = duration === seconds;
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => onSetDuration(seconds)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? "border-gold bg-gold/15 text-gold-bright"
                      : "border-gold-border bg-elevated text-parchment hover:border-gold hover:text-gold-bright"
                  }`}
                >
                  {minutes} min
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
              placeholder="Ej: 7 o 1:30"
              aria-label="Duración personalizada (minutos o minutos:segundos)"
              className="min-w-0 flex-1 rounded-lg border border-gold-border bg-surface px-3 py-2 text-sm text-parchment outline-none focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold-bright/40"
            />
            <button
              type="button"
              onClick={applyCustom}
              className="shrink-0 rounded-lg border border-gold bg-gold/15 px-4 py-2 text-sm font-bold text-gold-bright transition-colors hover:bg-gold/25"
            >
              Aplicar
            </button>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-muted">
            El valor se guarda en este dispositivo y se usa al iniciar o reiniciar.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggle}
            className="rounded-lg border border-gold bg-gold/10 px-4 py-3 text-sm font-bold text-gold-bright transition-colors hover:bg-gold/20"
          >
            {running ? "Pausar" : "Iniciar"}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-gold-border bg-elevated px-4 py-3 text-sm font-semibold text-parchment transition-colors hover:border-gold/60"
          >
            Reiniciar {formatClock(duration)}
          </button>
        </div>

        <button
          type="button"
          onClick={onExtendTen}
          className="w-full rounded-lg border border-gold-border bg-surface px-4 py-3 text-sm font-semibold text-muted transition-colors hover:border-gold/60 hover:text-parchment"
        >
          + 10 min · 6 turnos adicionales
        </button>

        <p className="text-center text-xs leading-relaxed text-muted">
          El reloj continúa aunque cierres esta ventana o salgas de la app. Se guarda
          en este dispositivo.
        </p>
      </div>
    </Modal>
  );
}
