"use client";

import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { useState } from "react";
import type { PenaltyLevel, RuleEntry } from "@/types/lairen";

const SOURCE_LABELS: Record<RuleEntry["source"], string> = {
  manual: "Manual Oficial",
  torneo: "Reglas de Torneo",
  infracciones: "Guía de Infracciones",
};

const CATEGORY_LABELS: Record<RuleEntry["category"], string> = {
  fundamentos: "Fundamentos",
  "fases-turno": "Fases del Turno",
  "zonas-cartas": "Zonas y Cartas",
  "pila-prioridad": "Pila y Prioridad",
  piramide: "Pirámide",
  glosario: "Glosario",
  "reglas-torneo": "Torneo",
  sanciones: "Sanciones",
};

const PENALTY_STYLES: Record<
  Exclude<PenaltyLevel, null | undefined>,
  { bg: string; color: string; border: string }
> = {
  "Sin penalización": {
    bg: "#1E293B",
    color: "#94A3B8",
    border: "#334155",
  },
  Warning: { bg: "#451A03", color: "#FBBF24", border: "#D97706" },
  "Game Loss": { bg: "#450A0A", color: "#F87171", border: "#DC2626" },
  Descalificación: { bg: "#3B0764", color: "#E879F9", border: "#9333EA" },
  "Descalificación y Expulsión Permanente": {
    bg: "#3B0764",
    color: "#E879F9",
    border: "#9333EA",
  },
};

interface RuleCardProps {
  entry: RuleEntry;
}

export function RuleCard({ entry }: RuleCardProps) {
  const [open, setOpen] = useState(false);
  const penaltyStyle = entry.penalty ? PENALTY_STYLES[entry.penalty] : null;

  return (
    <article className="surface-card overflow-hidden rounded-xl">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-3 p-4 text-left transition-colors hover:bg-elevated/50"
      >
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-gold-border bg-gold/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-bright">
              {SOURCE_LABELS[entry.source]}
            </span>
            <span className="rounded-full border border-gold-border/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
              {CATEGORY_LABELS[entry.category]}
            </span>
            {entry.sectionNumber && (
              <span className="text-[10px] font-semibold text-muted">
                § {entry.sectionNumber}
              </span>
            )}
          </div>

          <h2 className="font-display text-sm font-bold leading-snug text-parchment">
            {entry.title}
          </h2>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
            {entry.content.replace(/\n+/g, " ").slice(0, 160)}…
          </p>

          {penaltyStyle && (
            <span
              className="mt-2 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: penaltyStyle.bg,
                color: penaltyStyle.color,
                borderColor: penaltyStyle.border,
              }}
            >
              {entry.penalty}
            </span>
          )}
        </div>

        <CaretDown
          weight="bold"
          size={20}
          className={`mt-1 shrink-0 text-gold transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="border-t border-gold-border bg-obsidian/40 px-4 py-4">
          <p className="whitespace-pre-line text-sm leading-[1.6] text-parchment/90">
            {entry.content}
          </p>
          <p className="mt-4 flex flex-wrap gap-2 text-[10px] text-muted/70">
            <span>Página {entry.page}</span>
            {entry.keywords.slice(0, 5).map((keyword) => (
              <span key={keyword} className="rounded bg-surface px-1.5 py-0.5">
                #{keyword}
              </span>
            ))}
          </p>
        </div>
      )}
    </article>
  );
}
