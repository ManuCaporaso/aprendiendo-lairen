"use client";

import Fuse from "fuse.js";
import { useMemo, useState } from "react";
import { AuthorSignature } from "@/components/layout/AuthorSignature";
import { RuleCard } from "@/components/rules/RuleCard";
import {
  SearchHeader,
  type FilterChip,
} from "@/components/rules/SearchHeader";
import manualData from "@/data/manual-juego.json";
import torneoData from "@/data/reglas-torneo.json";
import type { RuleCategory, RuleEntry } from "@/types/lairen";

const ALL_ENTRIES = [...manualData, ...torneoData] as unknown as RuleEntry[];

const FREQUENT_QUERIES = [
  "La Pila",
  "Prioridad",
  "Pirámide de Interacciones",
  "Mulligan",
  "Sorpresivo",
  "Supervivencia",
  "Despertar",
  "Juego Lento",
];

const ESSENTIAL_TITLES = [
  "la pila",
  "¿que implica tener prioridad de juego?",
  "¿que es un mulligan?",
  "armado de mazos",
  "sorpresivo",
  "supervivencia",
  "despertar",
  "juego lento",
];

const CHIP_CATEGORIES: Record<FilterChip, RuleCategory[] | null> = {
  todos: null,
  glosario: ["glosario"],
  "fases-turno": ["fases-turno"],
  "pila-prioridad": ["pila-prioridad", "fundamentos"],
  piramide: ["piramide"],
  torneos: ["reglas-torneo"],
  sanciones: ["sanciones"],
};

const CHIP_LABELS: Record<FilterChip, string> = {
  todos: "Esenciales en mesa",
  glosario: "Glosario (A–Z)",
  "fases-turno": "Fases del turno",
  "pila-prioridad": "Pila, prioridad y fundamentos",
  piramide: "Pirámide de interacciones",
  torneos: "Reglas de torneo",
  sanciones: "Infracciones y sanciones",
};

interface SearchDoc extends RuleEntry {
  normalizedTitle: string;
  normalizedKeywords: string;
  normalizedContent: string;
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const SEARCH_DOCS: SearchDoc[] = ALL_ENTRIES.map((entry) => ({
  ...entry,
  normalizedTitle: normalize(entry.title),
  normalizedKeywords: normalize(entry.keywords.join(" ")),
  normalizedContent: normalize(entry.content),
}));

export default function ReglasPage() {
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState<FilterChip>("todos");

  const fuse = useMemo(
    () =>
      new Fuse(SEARCH_DOCS, {
        keys: [
          { name: "normalizedTitle", weight: 0.5 },
          { name: "normalizedKeywords", weight: 0.3 },
          { name: "normalizedContent", weight: 0.2 },
        ],
        threshold: 0.36,
        ignoreLocation: true,
        includeScore: true,
        minMatchCharLength: 2,
      }),
    []
  );

  const results = useMemo(() => {
    const text = normalize(query);
    const categories = CHIP_CATEGORIES[chip];

    // 1. Si hay texto de búsqueda, usamos Fuse y opcionalmente filtramos por chip
    if (text) {
      let found = fuse
        .search(text, { limit: 80 })
        .sort((a, b) => (a.score ?? 1) - (b.score ?? 1))
        .map((hit) => hit.item);

      if (categories) {
        found = found.filter((entry) => categories.includes(entry.category));
      }
      return found;
    }

    // 2. Si no hay búsqueda pero hay un chip seleccionado, mostramos toda esa categoría ordenada
    if (categories) {
      const filtered = ALL_ENTRIES.filter((entry) =>
        categories.includes(entry.category)
      );

      if (chip === "glosario") {
        return [...filtered].sort((a, b) =>
          a.title.localeCompare(b.title, "es", { sensitivity: "base" })
        );
      }

      return filtered;
    }

    // 3. Vista inicial (sin búsqueda ni filtro): Top 8 esenciales en orden curado
    const essentials = ESSENTIAL_TITLES.map((target) =>
      ALL_ENTRIES.find((entry) => normalize(entry.title).startsWith(target))
    ).filter((entry): entry is RuleEntry => Boolean(entry));

    return essentials.length > 0
      ? essentials
      : ALL_ENTRIES.filter((entry) => entry.isFrequent).slice(0, 8);
  }, [query, chip, fuse]);

  const sectionTitle = query
    ? "Resultados"
    : CHIP_LABELS[chip];

  return (
    <main className="min-h-dvh bg-obsidian pb-[calc(64px+var(--safe-bottom))]">
      <SearchHeader
        query={query}
        onQueryChange={setQuery}
        activeChip={chip}
        onChipChange={setChip}
      />

      <div className="mx-auto max-w-2xl px-4 py-5">
        {!query && (
          <section className="mb-6">
            <h2 className="mb-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-gold">
              Consultas frecuentes en mesa
            </h2>
            <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {FREQUENT_QUERIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuery(item)}
                  className="shrink-0 rounded-full border border-gold-border bg-surface px-3 py-1.5 text-xs font-semibold text-parchment/85 transition-colors hover:border-gold hover:text-gold-bright"
                >
                  {item}
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-parchment">
            {sectionTitle}
          </h2>
          <span className="text-xs text-muted">
            {results.length} {results.length === 1 ? "regla" : "reglas"}
          </span>
        </div>

        {results.length === 0 ? (
          <div className="surface-card rounded-xl px-5 py-10 text-center">
            <p className="text-sm text-muted">
              No encontramos reglas para{" "}
              <strong className="text-parchment">“{query}”</strong>. Probá con
              otra palabra o quitá los acentos.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {results.map((entry) => (
              <li key={entry.id}>
                <RuleCard entry={entry} />
              </li>
            ))}
          </ul>
        )}

        <p className="mt-8 text-center text-[11px] leading-relaxed text-muted/60">
          Fuente: Manual Oficial de Lairen TCG y Reglas de Torneo (incluye Guía de
          Procedimientos de Infracciones). Búsqueda disponible sin conexión.
        </p>

        <AuthorSignature />
      </div>
    </main>
  );
}