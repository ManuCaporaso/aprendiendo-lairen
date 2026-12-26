"use client";

import { Palette } from "@phosphor-icons/react/dist/ssr";
import { GiCrackedShield } from "react-icons/gi";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ColorPicker } from "./ColorPicker";
import { PLAYER_THEMES, type LifeBurst, type PlayerId, type PlayerThemeId } from "@/types/lairen";

interface PlayerPanelProps {
  playerId: PlayerId;
  name: string;
  life: number;
  theme: PlayerThemeId;
  burst: LifeBurst | null;
  rotated?: boolean;
  active?: boolean;
  onLifeChange: (delta: number) => void;
  onThemeChange: (theme: PlayerThemeId) => void;
  /** Temporizador sincronizado: mismo reloj (mismo source de tiempo) en ambos paneles. */
  timerClock?: string;
  timerFinished?: boolean;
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
  burst,
  rotated = false,
  active = false,
  onLifeChange,
  onThemeChange,
  timerClock,
  timerFinished = false,
}: PlayerPanelProps) {
  const pressRef = useRef<PressState | null>(null);
  const [themeOpen, setThemeOpen] = useState(false);
  const [imageOk, setImageOk] = useState(false);

  const themeDef =
    PLAYER_THEMES.find((t) => t.id === theme) ?? PLAYER_THEMES[0];

  // La imagen es opcional: si no existe o falla, queda el gradiente del tema.
  useEffect(() => {
    setImageOk(false);
    if (!themeDef.image) return;
    const probe = new window.Image();
    probe.onload = () => setImageOk(true);
    probe.onerror = () => setImageOk(false);
    probe.src = themeDef.image;
    return () => {
      probe.onload = null;
      probe.onerror = null;
    };
  }, [themeDef.image]);

  const applyDelta = (delta: number) => onLifeChange(delta);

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
      className={`relative flex-1 min-h-0 overflow-hidden select-none-touch shadow-[inset_0_0_0_1px_rgba(212,175,55,0.18)] ${
        rotated ? "rotate-180" : ""
      }`}
      style={{
        backgroundImage: `linear-gradient(155deg, ${themeDef.from} 0%, ${themeDef.to} 100%)`,
      }}
      aria-label={`Panel de ${name}`}
      data-player={playerId}
    >
      {/* Fondo opcional del tema + veladura para mantener el contraste. */}
      {themeDef.image && imageOk && (
        <>
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${themeDef.image}")` }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-black/45 to-black/55"
            aria-hidden
          />
        </>
      )}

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
          <span className="mb-0.5 rounded-full border border-gold/40 bg-black/25 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-bright">
            Turno
          </span>
        )}
        <span
          className="font-counter text-gold-glow font-bold leading-none text-parchment"
          style={{ fontSize: "clamp(3rem, min(16dvh, 8.5rem), 8.5rem)" }}
        >
          {life}
        </span>
        <span className="mt-1 font-display text-xs font-bold uppercase tracking-[0.2em] text-parchment/80">
          {name}
        </span>

        {life <= 5 && (
          <span className="mt-2 flex animate-[survival-pulse_1.4s_ease-in-out_infinite] items-center gap-1.5 rounded-full border border-gold bg-[#451A03]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FBBF24] shadow-[0_0_18px_rgba(212,175,55,0.35)]">
            <GiCrackedShield size={18} aria-hidden />
            Supervivencia
          </span>
        )}
      </div>

      {/* Temporizador grande dentro de la mitad de pantalla de cada jugador.
          Ambos paneles reciben el mismo `timerClock` (misma fuente de tiempo:
          el restante se calcula del timestamp, así no hay desfasajes).
          En el panel del oponente (sector rotado 180°) el temporizador
          hereda ese giro, igual que el resto del panel. */}
      {typeof timerClock === "string" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center gap-0">
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.25em] text-parchment/70 leading-none">
            Tiempo restante
          </span>
          <span
            className={`font-counter tabular-nums ${
              timerFinished ? "text-red-300" : "text-gold-bright text-gold-glow"
            }`}
            style={{ fontSize: "clamp(1.5rem, min(11vw, 5.5dvh), 3.75rem)" }}
            aria-label={
              timerFinished
                ? `Tiempo restante: ${timerClock} (tiempo cumplido)`
                : `Tiempo restante: ${timerClock}`
            }
          >
            {timerClock}
          </span>
        </div>
      )}

      {/* Selector de color */}
      <button
        type="button"
        aria-label={`Cambiar color de ${name}`}
        className="absolute right-3 top-3 z-20 rounded-full border border-gold-border bg-black/35 p-2 text-parchment/80 backdrop-blur transition-colors hover:border-gold hover:text-gold-bright"
        onClick={() => setThemeOpen(true)}
      >
        <Palette weight="duotone" size={24} />
      </button>

      {/* Acumulado de la ráfaga. Vive dentro del panel rotado, así el rival lo lee derecho. */}
      {burst && (
        <span
          key={burst.id}
          className={`life-delta-float pointer-events-none absolute top-1/2 z-20 font-counter text-4xl font-bold transition-opacity duration-300 ${
            burst.fading ? "opacity-0" : "opacity-100"
          } ${burst.delta >= 0 ? "text-emerald-300" : "text-red-300"}`}
          style={burst.delta >= 0 ? { right: "18%" } : { left: "18%" }}
          aria-hidden
        >
          {burst.delta > 0 ? `+${burst.delta}` : burst.delta}
        </span>
      )}

      {themeOpen && (
        /* El panel ya tiene rotate-180 cuando es el rival: NO contra-rotar.
           Así el selector hereda ese giro y se lee derecho desde arriba
           (0deg en el panel de VOS). Los botones siguen recibiendo toques
           normalmente porque CSS transform no altera el hit-testing. */
        <div className="absolute inset-0 z-30">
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
