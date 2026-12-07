"use client";

import { ArrowCounterClockwise, Scroll } from "@phosphor-icons/react/dist/ssr";
import { GiPerspectiveDiceSixFacesRandom, GiSandsOfTime } from "react-icons/gi";

interface CenterControlsProps {
  clock: string;
  timerRunning: boolean;
  timerFinished: boolean;
  turn: 1 | 2;
  wakeLockActive: boolean;
  onOpenTimer: () => void;
  onOpenDice: () => void;
  onOpenHistory: () => void;
  onSwitchTurn: () => void;
  onReset: () => void;
}

interface ControlButtonProps {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  accent?: boolean;
  alert?: boolean;
}

function ControlButton({
  label,
  onClick,
  children,
  accent = false,
  alert = false,
}: ControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition-colors ${
        alert
          ? "text-red-300"
          : accent
            ? "text-gold-bright"
            : "text-parchment/80 hover:text-gold-bright"
      }`}
    >
      {children}
      <span className="max-w-full truncate text-[10px] font-semibold uppercase tracking-wider">
        {label}
      </span>
    </button>
  );
}

export function CenterControls({
  clock,
  timerRunning,
  timerFinished,
  turn,
  wakeLockActive,
  onOpenTimer,
  onOpenDice,
  onOpenHistory,
  onSwitchTurn,
  onReset,
}: CenterControlsProps) {
  return (
    <div className="relative z-10 flex h-14 shrink-0 items-stretch justify-between gap-1 border-y border-gold-border bg-[#0D0F14] px-2 shadow-[0_0_24px_rgba(0,0,0,0.6)]">
      <ControlButton
        label={timerFinished ? "Tiempo!" : clock}
        onClick={onOpenTimer}
        accent={timerRunning}
        alert={timerFinished}
      >
        <span className="relative flex items-center justify-center">
          <GiSandsOfTime size={22} aria-hidden />
          {timerRunning && (
            <span className="absolute -right-2 -top-1 size-1.5 animate-pulse rounded-full bg-emerald-400" />
          )}
        </span>
      </ControlButton>

      <ControlButton label="Turno" onClick={onSwitchTurn} accent>
        <span className="font-display text-lg font-bold leading-none">
          {turn === 1 ? "I" : "II"}
        </span>
      </ControlButton>

      <ControlButton label="Reset" onClick={onReset}>
        <ArrowCounterClockwise weight="bold" size={22} />
      </ControlButton>

      <ControlButton label="Dado" onClick={onOpenDice}>
        <GiPerspectiveDiceSixFacesRandom size={24} aria-hidden />
      </ControlButton>

      <ControlButton label="Historial" onClick={onOpenHistory}>
        <Scroll weight="duotone" size={22} />
      </ControlButton>

      <span
        className={`pointer-events-none absolute right-2 top-0.5 text-[8px] uppercase tracking-widest ${
          wakeLockActive ? "text-emerald-400/80" : "text-muted/40"
        }`}
        aria-label={wakeLockActive ? "Pantalla bloqueada" : undefined}
      >
        {wakeLockActive ? "● awake" : "○ sleep"}
      </span>
    </div>
  );
}
