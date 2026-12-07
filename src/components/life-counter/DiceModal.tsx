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
import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";

interface DiceModalProps {
  open: boolean;
  onClose: () => void;
}

type DiceMode = "d6" | "coin";
type CoinResult = "cara" | "cruz";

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
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setRolling(false);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    }
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [open]);

  const roll = () => {
    if (rolling) return;
    setRolling(true);
    setDice(null);
    setCoin(null);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (mode === "d6") {
        setDice(1 + Math.floor(Math.random() * 6));
      } else {
        setCoin(Math.random() < 0.5 ? "cara" : "cruz");
      }
      setRolling(false);
    }, 650);
  };

  const Face = dice ? DICE_FACES[dice - 1] : GiPerspectiveDiceSixFacesRandom;

  return (
    <Modal open={open} onClose={onClose} title="Dado y moneda" eyebrow="Azar de mesa">
      <div className="flex flex-col items-center gap-5">
        <div className="flex w-full gap-2 rounded-xl border border-gold-border bg-surface p-1">
          {(["d6", "coin"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setMode(option);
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
              size={112}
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
          {rolling
            ? "..."
            : mode === "d6"
              ? dice
                ? `Sacaste ${dice}`
                : "Lanzá el dado"
              : coin
                ? `Salió ${coin}`
                : "Lanzá la moneda"}
        </p>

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
