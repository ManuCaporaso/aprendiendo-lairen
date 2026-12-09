"use client";

import Fuse from "fuse.js";
import { MagnifyingGlass, XCircle } from "@phosphor-icons/react/dist/ssr";
import { GiGavel } from "react-icons/gi";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthorSignature } from "@/components/layout/AuthorSignature";
import { CardCard } from "@/components/cards/CardCard";
import cardsData from "@/data/cartas.json";
import {
  ALL_EXPANSIONS,
  ALL_RARITIES,
  ALL_TYPES,
  EXPANSION_OPTIONS,
  RARITY_OPTIONS,
  TYPE_OPTIONS,
  expansionLabel,
  rarityStyle,
  typeLabel,
} from "@/lib/cards";
import { normalizeSearchText } from "@/lib/search";
import type { CardEntry } from "@/types/lairen";

const ALL_CARDS = cardsData as CardEntry[];
const PAGE_SIZE = 30;
const RULING_COUNT = ALL_CARDS.filter((card) => card.aclaraciones !== null).length;

interface CardSearchDoc extends CardEntry {
  normalizedNombre: string;
  normalizedTexto: string;
  normalizedSubtipos: string;
  normalizedAclaraciones: string;
}

const SEARCH_DOCS: CardSearchDoc[] = ALL_CARDS.map((card) => ({
  ...card,
  normalizedNombre: normalizeSearchText(card.nombre),
  normalizedTexto: normalizeSearchText(card.texto ?? ""),
  normalizedSubtipos: normalizeSearchText(
    [card.subtipos.join(" "), card.supertipo ?? ""].filter(Boolean).join(" ")
  ),
  normalizedAclaraciones: normalizeSearchText(card.aclaraciones ?? ""),
}));

export default function CartasPage() {
  const [query, setQuery] = useState("");
  const [expansion, setExpansion] = useState<string>(ALL_EXPANSIONS);
  const [tipo, setTipo] = useState<string>(ALL_TYPES);
  const [rareza, setRareza] = useState<string>(ALL_RARITIES);
  const [onlyRulings, setOnlyRulings] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const fuse = useMemo(
    () =>
      new Fuse(SEARCH_DOCS, {
        keys: [
          { name: "normalizedNombre", weight: 0.5 },
          { name: "normalizedTexto", weight: 0.2 },
          { name: "normalizedSubtipos", weight: 0.2 },
          { name: "normalizedAclaraciones", weight: 0.1 },
        ],
        threshold: 0.36,
        ignoreLocation: true,
        includeScore: true,
        minMatchCharLength: 2,
      }),
    []
  );

  const results = useMemo(() => {
    const text = normalizeSearchText(query);
    const matches = text
      ? fuse.search(text).map((hit) => hit.item)
      : [...ALL_CARDS].sort((a, b) =>
          a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" })
        );

    return matches.filter(
      (card) =>
        (expansion === ALL_EXPANSIONS || card.expansion === expansion) &&
        (tipo === ALL_TYPES || card.tipo === tipo) &&
        (rareza === ALL_RARITIES || card.rareza === rareza) &&
        (!onlyRulings || card.aclaraciones !== null)
    );
  }, [query, expansion, tipo, rareza, onlyRulings, fuse]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, expansion, tipo, rareza, onlyRulings]);

  const resetFilters = useCallback(() => {
    setQuery("");
    setExpansion(ALL_EXPANSIONS);
    setTipo(ALL_TYPES);
    setRareza(ALL_RARITIES);
    setOnlyRulings(false);
  }, []);

  const hasFilters =
    Boolean(query) ||
    expansion !== ALL_EXPANSIONS ||
    tipo !== ALL_TYPES ||
    rareza !== ALL_RARITIES ||
    onlyRulings;

  return (
    <main className="min-h-dvh bg-obsidian pb-[calc(64px+var(--safe-bottom))]">
      <header className="sticky top-0 z-30 border-b border-gold-border bg-obsidian/95 px-4 pb-3 pt-4 backdrop-blur-md">
        <div className="mx-auto max-w-3xl">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h1 className="font-display text-xl font-bold text-gold-bright">
              Cartas
            </h1>
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted">
              Catálogo oficial · {ALL_CARDS.length} cartas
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
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre, habilidad o subtipo…"
              aria-label="Buscar cartas"
              className="w-full rounded-xl border border-gold-border bg-surface py-2.5 pl-10 pr-10 text-sm text-parchment placeholder:text-muted/70 outline-none transition-colors focus:border-gold"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-gold-bright"
              >
                <XCircle weight="fill" size={20} />
              </button>
            )}
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2">
            <label className="sr-only" htmlFor="filter-expansion">
              Filtrar por expansión
            </label>
            <select
              id="filter-expansion"
              value={expansion}
              onChange={(event) => setExpansion(event.target.value)}
              aria-label="Filtrar por expansión"
              className={`min-w-0 rounded-lg border bg-surface px-2 py-2 text-[11px] font-semibold outline-none transition-colors focus:border-gold ${
                expansion === ALL_EXPANSIONS
                  ? "border-gold-border text-muted"
                  : "border-gold text-gold-bright"
              }`}
            >
              <option value={ALL_EXPANSIONS}>Todas las expansiones</option>
              {EXPANSION_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {expansionLabel(value)}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="filter-tipo">
              Filtrar por tipo
            </label>
            <select
              id="filter-tipo"
              value={tipo}
              onChange={(event) => setTipo(event.target.value)}
              aria-label="Filtrar por tipo"
              className={`min-w-0 rounded-lg border bg-surface px-2 py-2 text-[11px] font-semibold outline-none transition-colors focus:border-gold ${
                tipo === ALL_TYPES
                  ? "border-gold-border text-muted"
                  : "border-gold text-gold-bright"
              }`}
            >
              <option value={ALL_TYPES}>Todos los tipos</option>
              {TYPE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {typeLabel(value)}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="filter-rareza">
              Filtrar por rareza
            </label>
            <select
              id="filter-rareza"
              value={rareza}
              onChange={(event) => setRareza(event.target.value)}
              aria-label="Filtrar por rareza"
              className={`min-w-0 rounded-lg border bg-surface px-2 py-2 text-[11px] font-semibold outline-none transition-colors focus:border-gold ${
                rareza === ALL_RARITIES
                  ? "border-gold-border text-muted"
                  : "border-gold text-gold-bright"
              }`}
              style={
                rareza === ALL_RARITIES
                  ? undefined
                  : { color: rarityStyle(rareza).color }
              }
            >
              <option value={ALL_RARITIES}>Todas las rarezas</option>
              {RARITY_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {rarityStyle(value).label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setOnlyRulings((value) => !value)}
            aria-pressed={onlyRulings}
            className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              onlyRulings
                ? "border-gold bg-gold/15 text-gold-bright"
                : "border-gold-border bg-surface text-muted hover:text-parchment"
            }`}
          >
            <GiGavel size={14} aria-hidden />
            Con aclaración oficial ({RULING_COUNT})
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-parchment">
            {query ? "Resultados" : "Todas las cartas"}
          </h2>
          <span className="text-xs text-muted">
            {results.length === 0
              ? "Sin resultados"
              : `${Math.min(visibleCount, results.length)} de ${results.length} cartas`}
          </span>
        </div>

        {results.length === 0 ? (
          <div className="surface-card rounded-xl px-5 py-10 text-center">
            <p className="text-sm text-muted">
              No encontramos cartas para{" "}
              <strong className="text-parchment">“{query || "estos filtros"}”</strong>.
              Probá sin acentos o quitando algún filtro.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-full border border-gold px-4 py-1.5 text-xs font-semibold text-gold-bright transition-colors hover:bg-gold/10"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <ul className="grid gap-3 sm:grid-cols-2">
              {results.slice(0, visibleCount).map((card) => (
                <li key={card.id}>
                  <CardCard card={card} />
                </li>
              ))}
            </ul>

            {visibleCount < results.length && (
              <div className="mt-5 flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  className="rounded-full border border-gold bg-gold/10 px-5 py-2 text-xs font-bold uppercase tracking-wider text-gold-bright transition-colors hover:bg-gold/20"
                >
                  Cargar {Math.min(PAGE_SIZE, results.length - visibleCount)} más
                </button>
                <span className="text-[11px] text-muted/70">
                  Quedan {results.length - visibleCount} cartas
                </span>
              </div>
            )}
          </>
        )}

        <p className="mt-8 text-center text-[11px] leading-relaxed text-muted/60">
          Catálogo oficial de Lairen: La Historia. Búsqueda y filtros disponibles
          sin conexión.
        </p>

        <AuthorSignature />
      </div>
    </main>
  );
}
