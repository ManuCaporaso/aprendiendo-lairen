"use client";

import { Palette } from "@phosphor-icons/react/dist/ssr";
import { GiCrackedShield } from "react-icons/gi";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ColorPicker } from "./ColorPicker";
import type { PlayerId, PlayerThemeId } from "@/types/lairen";
import { PLAYER_THEMES } from "@/types/lairen";

interface PlayerPanelProps {
  playerId: PlayerId;
  name: string;
  life: number;
  theme: PlayerThemeId;
  rotated?: boolean;
  active?: boolean;
  onLifeChange: (delta: number) => void;
  onThemeChange: (theme: PlayerThemeId) => void;
}

type Side = -1 | 1;

interface PressState {
  side: Side;
  longFired: boolean;
  timer: number | null;
}

export function PlayerPanel({
  playerId,
  name,
  life,
  theme,
  rotated = false,
  active = false,
  onLifeChange,
  onThemeChange,
}: PlayerPanelProps) {
  const pressRef = useRef<PressState | null>(null);
  const floatSeq = useRef(0);
  const [float, setFloat] = useState<{ id: number; delta: number } | null>(null);
  const [themeOpen, setThemeOpen] = useState(false);

  const themeDef =
    PLAYER_THEMES.find((t) => t.id === theme) ?? PLAYER_THEMES[0];

  const applyDelta = (delta: number) => {
    onLifeChange(delta);
    floatSeq.current += 1;
    setFloat({ id: floatSeq.current, delta });
  };

  useEffect(() => {
    if (!float) return;
    const id = window.setTimeout(() => setFloat(null), 1500);
    return () => window.clearTimeout(id);
  }, [float]);

  const startPress = (event: PointerEvent<HTMLButtonElement>, side: Side) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (themeOpen) return;
    event.preventDefault();
    const state: PressState = { side, longFired: false, timer: null };
    state.timer = window.setTimeout(() => {
      state.longFired = true;
      applyDelta(side * 5);
    }, 400);
    pressRef.current = state;
  };

  const endPress = (side: Side) => {
    const state = pressRef.current;
    if (!state || state.side !== side) return;
    if (state.timer !== null) window.clearTimeout(state.timer);
    pressRef.current = null;
    if (!state.longFired) applyDelta(side);
  };

  const cancelPress = () => {
    const state = pressRef.current;
    if (state?.timer !== null && state?.timer !== undefined) {
      window.clearTimeout(state.timer);
    }
    pressRef.current = null;
  };

  useEffect(() => cancelPress, []);

  return (
    <section
      className={`relative flex-1 overflow-hidden select-none-touch shadow-[inset_0_0_0_1px_rgba(212,175,55,0.18)] ${
        rotated ? "rotate-180" : ""
      }`}
      style={{
        backgroundImage: `linear-gradient(155deg, ${themeDef.from} 0%, ${themeDef.to} 100%)`,
      }}
      aria-label={`Panel de ${name}`}
      data-player={playerId}
    >
      {/* Zonas táctiles: izquierda resta, derecha suma */}
      <div className="absolute inset-0 flex">
        <button
          type="button"
          aria-label={`Quitar 1 vida a ${name} (mantener para quitar 5)`}
          className="h-full w-1/2 touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-bright/70"
          onPointerDown={(e) => startPress(e, -1)}
          onPointerUp={() => endPress(-1)}
          onPointerLeave={cancelPress}
          onPointerCancel={cancelPress}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        />
        <button
          type="button"
          aria-label={`Sumar 1 vida a ${name} (mantener para sumar 5)`}
          className="h-full w-1/2 touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-bright/70"
          onPointerDown={(e) => startPress(e, 1)}
          onPointerUp={() => endPress(1)}
          onPointerLeave={cancelPress}
          onPointerCancel={cancelPress}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        />
      </div>

      {/* Filete dorado central */}
      <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-gold/15" />
      <div className="pointer-events-none absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-gold/15" />

      {/* Número y etiquetas */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        {active && (
          <span className="mb-1 rounded-full border border-gold/40 bg-black/25 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-bright">
            Turno
          </span>
        )}
        <span
          className="font-counter text-gold-glow font-bold leading-none text-parchment"
          style={{ fontSize: "clamp(5.5rem, 22vw, 8.5rem)" }}
        >
          {life}
        </span>
        <span className="mt-2 font-display text-xs font-bold uppercase tracking-[0.2em] text-parchment/80">
          {name}
        </span>

        {life <= 5 && (
          <span className="mt-3 flex animate-[survival-pulse_1.4s_ease-in-out_infinite] items-center gap-1.5 rounded-full border border-gold bg-[#451A03]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FBBF24] shadow-[0_0_18px_rgba(212,175,55,0.35)]">
            <GiCrackedShield size={18} aria-hidden />
            Supervivencia
          </span>
        )}
      </div>

      {/* Selector de color */}
      <button
        type="button"
        aria-label={`Cambiar color de ${name}`}
        className="absolute right-3 top-3 z-20 rounded-full border border-gold-border bg-black/35 p-2 text-parchment/80 backdrop-blur transition-colors hover:border-gold hover:text-gold-bright"
        onClick={() => setThemeOpen(true)}
      >
        <Palette weight="duotone" size={24} />
      </button>

      {/* Feedback del delta */}
      {float && (
        <span
          key={float.id}
          className={`life-delta-float pointer-events-none absolute top-1/2 z-20 font-counter text-4xl font-bold ${
            float.delta > 0 ? "text-emerald-300" : "text-red-300"
          }`}
          style={float.delta > 0 ? { right: "18%" } : { left: "18%" }}
        >
          {float.delta > 0 ? `+${float.delta}` : float.delta}
        </span>
      )}

      {themeOpen && (
        <div className={`absolute inset-0 z-30 ${rotated ? "rotate-180" : ""}`}>
          <ColorPicker
            current={theme}
            onSelect={(next) => {
              onThemeChange(next);
              setThemeOpen(false);
            }}
            onClose={() => setThemeOpen(false)}
          />
        </div>
      )}
    </section>
  );
}
