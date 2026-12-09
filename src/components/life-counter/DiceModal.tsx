"use client";

import {
  GiDiceSixFacesFive,
  GiDiceSixFacesFour,
  GiDiceSixFacesOne,
  GiDiceSixFacesSix,
  GiDiceSixFacesThree,
  GiDiceSixFacesTwo,
  GiPerspectiveDiceSixFacesRandom,
} from "react-icons/gi";
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";

interface DiceModalProps {
  open: boolean;
  onClose: () => void;
}

type DiceMode = "d6" | "coin";
type CoinResult = "cara" | "cruz";
type Orientation = "self" | "rival";

const ROLL_MS = 650;
const DISPLAY_MS = 1500;

const DICE_FACES = [
  GiDiceSixFacesOne,
  GiDiceSixFacesTwo,
  GiDiceSixFacesThree,
  GiDiceSixFacesFour,
  GiDiceSixFacesFive,
  GiDiceSixFacesSix,
];

export function DiceModal({ open, onClose }: DiceModalProps) {
  const [mode, setMode] = useState<DiceMode>("d6");
  const [rolling, setRolling] = useState(false);
  const [dice, setDice] = useState<number | null>(null);
  const [coin, setCoin] = useState<CoinResult | null>(null);
  const [orientation, setOrientation] = useState<Orientation>("self");
  const rollTimer = useRef<number | null>(null);
  const flipTimer = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (rollTimer.current !== null) window.clearTimeout(rollTimer.current);
    if (flipTimer.current !== null) window.clearTimeout(flipTimer.current);
    rollTimer.current = null;
    flipTimer.current = null;
  }, []);

  useEffect(() => {
    if (!open) {
      clearTimers();
      setRolling(false);
      setDice(null);
      setCoin(null);
      setOrientation("self");
    }
    return () => clearTimers();
  }, [open, clearTimers]);

  const flipToOtherSide = () => {
    setOrientation((prev) => (prev === "self" ? "rival" : "self"));
  };

  const roll = () => {
    // Tocar rápido cancela animación y giro pendientes antes de empezar otra.
    clearTimers();
    setRolling(true);
    setDice(null);
    setCoin(null);

    rollTimer.current = window.setTimeout(() => {
      rollTimer.current = null;
      if (mode === "d6") {
        setDice(1 + Math.floor(Math.random() * 6));
      } else {
        setCoin(Math.random() < 0.5 ? "cara" : "cruz");
      }
      setRolling(false);

      // El resultado se muestra 1.5 s mirando a quien tiró; después el bloque
      // completo se pasa al otro lado de la mesa.
      flipTimer.current = window.setTimeout(() => {
        flipTimer.current = null;
        flipToOtherSide();
      }, DISPLAY_MS);
    }, ROLL_MS);
  };

  const Face = dice ? DICE_FACES[dice - 1] : GiPerspectiveDiceSixFacesRandom;
  const facingRival = orientation === "rival";

  const resultText = rolling
    ? "..."
    : mode === "d6"
      ? dice
        ? `Resultado: ${dice}`
        : "Lanzá el dado"
      : coin
        ? `Resultado: ${coin}`
        : "Lanzá la moneda";

  return (
    <Modal open={open} onClose={onClose} title="Dado y moneda" eyebrow="Azar de mesa">
      {/* El header (incluida la X) queda fijo; gira solo el bloque de juego. */}
      <div
        className={`flex flex-col items-center gap-4 transition-transform duration-500 ease-in-out ${
          facingRival ? "rotate-180" : "rotate-0"
        }`}
      >
        <div className="flex w-full gap-2 rounded-xl border border-gold-border bg-surface p-1">
          {(["d6", "coin"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                clearTimers();
                setMode(option);
                setRolling(false);
                setDice(null);
                setCoin(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold uppercase tracking-widest transition-colors ${
                mode === option
                  ? "bg-gold/15 text-gold-bright"
                  : "text-muted hover:text-parchment"
              }`}
            >
              {option === "d6" ? "Dado D6" : "Moneda"}
            </button>
          ))}
        </div>

        <div className="flex h-40 w-full items-center justify-center">
          {mode === "d6" ? (
            <Face
              size={104}
              className={rolling ? "animate-spin text-gold-bright" : "text-gold-bright"}
              aria-hidden
            />
          ) : (
            <div
              className={`flex size-28 items-center justify-center rounded-full border-4 border-gold bg-gradient-to-br from-[#6B4F1D] to-[#9A7328] font-display text-lg font-bold uppercase tracking-widest text-parchment shadow-gold ${
                rolling ? "animate-spin" : ""
              }`}
            >
              {coin ?? "?"}
            </div>
          )}
        </div>

        <p className="font-counter text-2xl font-bold text-parchment" aria-live="polite">
          {resultText}
        </p>

        <span className="rounded-full border border-gold/40 bg-black/30 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-bright">
          {facingRival ? "Turno del RIVAL" : "Turno de VOS"}
        </span>

        <button
          type="button"
          onClick={roll}
          className="w-full rounded-xl border border-gold bg-gold/10 px-4 py-3 text-sm font-bold uppercase tracking-widest text-gold-bright transition-colors hover:bg-gold/20"
        >
          {rolling ? "Tirando…" : "Lanzar"}
        </button>
      </div>
    </Modal>
  );
}
