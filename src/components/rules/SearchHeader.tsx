"use client";

import {
  GiCrossedSwords,
  GiGavel,
  GiGreatPyramid,
  GiHourglass,
  GiTrophyCup,
} from "react-icons/gi";
import { MagnifyingGlass, XCircle } from "@phosphor-icons/react/dist/ssr";
import type { ComponentType } from "react";

export type FilterChip =
  | "todos"
  | "glosario"
  | "fases-turno"
  | "pila-prioridad"
  | "piramide"
  | "torneos"
  | "sanciones";

interface ChipDef {
  id: FilterChip;
  label: string;
  Icon?: ComponentType<{ size?: number | string; className?: string; "aria-hidden"?: boolean }>;
}

const CHIPS: ChipDef[] = [
  { id: "todos", label: "Todos" },
  { id: "glosario", label: "Glosario", Icon: GiCrossedSwords },
  { id: "fases-turno", label: "Fases y Turno", Icon: GiHourglass },
  { id: "pila-prioridad", label: "Pila y Prioridad", Icon: GiCrossedSwords },
  { id: "piramide", label: "Pirámide", Icon: GiGreatPyramid },
  { id: "torneos", label: "Torneos", Icon: GiTrophyCup },
  { id: "sanciones", label: "Sanciones", Icon: GiGavel },
];

interface SearchHeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  activeChip: FilterChip;
  onChipChange: (chip: FilterChip) => void;
}

export function SearchHeader({
  query,
  onQueryChange,
  activeChip,
  onChipChange,
}: SearchHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-gold-border bg-obsidian/95 px-4 pb-3 pt-4 backdrop-blur-md">
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h1 className="font-display text-xl font-bold text-gold-bright">Reglas</h1>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">
            Grimorio de consulta
          </p>
        </div>

        <div className="relative">
          <MagnifyingGlass
            weight="duotone"
            size={20}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gold"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar una regla, palabra clave o sanción…"
            aria-label="Buscar reglas"
            className="w-full rounded-xl border border-gold-border bg-surface py-3 pl-10 pr-11 text-sm text-parchment placeholder:text-muted/70 outline-none transition-colors focus:border-gold"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-gold-bright"
            >
              <XCircle weight="fill" size={20} />
            </button>
          )}
        </div>

        <div className="scrollbar-none -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          {CHIPS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onChipChange(id)}
              aria-pressed={activeChip === id}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeChip === id
                  ? "border-gold bg-gold/15 text-gold-bright"
                  : "border-gold-border bg-surface text-muted hover:text-parchment"
              }`}
            >
              {Icon && <Icon size={16} aria-hidden />}
              {label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
