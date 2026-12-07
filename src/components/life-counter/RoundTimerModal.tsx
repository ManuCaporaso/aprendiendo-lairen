"use client";

import { GiSandsOfTime } from "react-icons/gi";
import { Modal } from "@/components/ui/Modal";

interface RoundTimerModalProps {
  open: boolean;
  onClose: () => void;
  clock: string;
  running: boolean;
  finished: boolean;
  onToggle: () => void;
  onReset: () => void;
  onExtendTen: () => void;
}

export function RoundTimerModal({
  open,
  onClose,
  clock,
  running,
  finished,
  onToggle,
  onReset,
  onExtendTen,
}: RoundTimerModalProps) {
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
            Reiniciar 35:00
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
