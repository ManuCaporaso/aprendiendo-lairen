"use client";

import { GiGavel } from "react-icons/gi";
import {
  expansionLabel,
  formatCardType,
  rarityStyle,
  titleCase,
} from "@/lib/cards";
import type { CardEntry } from "@/types/lairen";

interface CardCardProps {
  card: CardEntry;
}

export function CardCard({ card }: CardCardProps) {
  const rarity = rarityStyle(card.rareza);
  const isUnit = card.tipo === "UNIDAD";

  return (
    <article
      className="surface-card relative flex flex-col overflow-hidden rounded-xl p-4"
      style={{
        borderLeft: `3px solid ${rarity.color}`,
        boxShadow: `inset 0 0 32px ${rarity.glow}, var(--shadow-grimoire)`,
      }}
    >
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span
              className="rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em]"
              style={{
                color: rarity.color,
                borderColor: `${rarity.color}66`,
                backgroundColor: rarity.bg,
              }}
            >
              {rarity.label}
            </span>
            <span className="text-[10px] uppercase tracking-[0.12em] text-muted">
              {expansionLabel(card.expansion)}
            </span>
          </div>

          <h2 className="font-display text-base font-bold leading-snug text-parchment">
            {titleCase(card.nombre)}
          </h2>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-gold/85">
            {formatCardType(card)}
          </p>
        </div>

        <div
          aria-label={`Coste ${card.coste ?? "desconocido"}`}
          title={`Coste: ${card.coste ?? "desconocido"}`}
          className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full border border-gold/70 bg-gradient-to-br from-[#E9C45E] via-gold to-[#8A6512] text-obsidian shadow-[0_0_14px_rgba(212,175,55,0.35)]"
        >
          <span className="font-counter text-lg font-bold leading-none">
            {card.coste ?? "?"}
          </span>
          <span className="mt-0.5 text-[7px] font-bold uppercase leading-none tracking-widest opacity-70">
            oro
          </span>
        </div>
      </header>

      {card.texto ? (
        <p className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-parchment/85">
          {card.texto}
        </p>
      ) : (
        <p className="mt-3 text-[13px] italic text-muted/70">
          Sin texto de habilidad.
        </p>
      )}

      {card.aclaraciones && (
        <div className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2.5">
          <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200">
            <GiGavel size={14} aria-hidden />
            Aclaración Oficial (Ruling)
          </p>
          <p className="whitespace-pre-line text-xs leading-relaxed text-amber-100/85">
            {card.aclaraciones}
          </p>
        </div>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 pt-3">
        <span className="font-display text-[10px] uppercase tracking-[0.14em] text-muted/60">
          Lairen · La Historia
        </span>

        {isUnit && (
          <div
            className="flex flex-col items-center rounded-lg border border-gold-border bg-obsidian/70 px-3 py-1.5"
            aria-label={`Fuerza ${card.fuerza ?? 0}, resistencia ${card.resistencia ?? 0}`}
          >
            <span className="text-[7px] font-bold uppercase tracking-[0.18em] text-muted">
              F / R
            </span>
            <span className="font-counter text-base font-bold leading-tight text-gold-bright">
              {card.fuerza ?? "—"} / {card.resistencia ?? "—"}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
