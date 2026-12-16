import type { CardEntry } from "@/types/lairen";

export const ALL_EXPANSIONS = "TODAS";
export const ALL_TYPES = "TODOS";
export const ALL_RARITIES = "TODAS";
export const ALL_SUBTIPOS = "TODOS";

/** Lista única de subtipos presentes en el catálogo, ordenada A–Z. */
export function collectSubtipos(cards: CardEntry[]): string[] {
  const values = new Set<string>();
  for (const card of cards) {
    for (const subtipo of card.subtipos) {
      const value = subtipo.trim();
      if (value) values.add(value);
    }
  }
  return [...values].sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base" })
  );
}

export const EXPANSION_OPTIONS = [
  "BOSQUE VIEJO",
  "CATACLISMO",
  "DISCORDIA",
  "ESCAMAS AVERNALES",
  "HERMANDAD EN BERIN",
  "PROFUNDIDADES",
  "RESURGIR",
] as const;

export const TYPE_OPTIONS = [
  "UNIDAD",
  "ACCION",
  "TESORO",
  "ARMA",
  "MONUMENTO",
  "ESCENARIO",
] as const;

export const RARITY_OPTIONS = [
  "BRONCE",
  "PLATA",
  "ORO",
  "DIAMANTE",
  "ESMERALDA",
] as const;

const MINOR_WORDS = new Set([
  "de",
  "del",
  "la",
  "el",
  "los",
  "las",
  "y",
  "en",
  "un",
  "una",
]);

/** "ABSORCIÓN RITUAL" → "Absorción Ritual", "HERMANDAD EN BERIN" → "Hermandad en Berin". */
export function titleCase(value: string): string {
  const words = value.toLowerCase().split(/\s+/).filter(Boolean);
  return words
    .map((word, index) => {
      if (index > 0 && index < words.length - 1 && MINOR_WORDS.has(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

const TYPE_LABELS: Record<string, string> = {
  UNIDAD: "Unidad",
  ACCION: "Acción",
  TESORO: "Tesoro",
  ARMA: "Arma",
  MONUMENTO: "Monumento",
  ESCENARIO: "Escenario",
};

const TYPE_DISPLAY: Record<string, string> = {
  UNIDAD: "UNIDAD",
  ACCION: "ACCIÓN",
  TESORO: "TESORO",
  ARMA: "ARMA",
  MONUMENTO: "MONUMENTO",
  ESCENARIO: "ESCENARIO",
};

const SUPERTIPO_DISPLAY: Record<string, string> = {
  REALEZA: "REALEZA",
  RAPIDA: "RÁPIDA",
  COMUN: "COMÚN",
};

export function typeLabel(value: string | null): string {
  if (!value) return "—";
  return TYPE_LABELS[value] ?? titleCase(value);
}

export function expansionLabel(value: string | null): string {
  return value ? titleCase(value) : "Sin expansión";
}

/** Línea de tipo estilo TCG: UNIDAD · ELFO / JAKARI · UNIDAD · REALEZA — GIGANTE. */
export function formatCardType(card: CardEntry): string {
  const tipo = card.tipo
    ? (TYPE_DISPLAY[card.tipo] ?? titleCase(card.tipo).toUpperCase())
    : "—";
  const supertipo = card.supertipo
    ? (SUPERTIPO_DISPLAY[card.supertipo] ?? titleCase(card.supertipo).toUpperCase())
    : null;
  const subtipos = card.subtipos.filter(Boolean);

  let line = tipo;
  if (supertipo) line += ` · ${supertipo}`;
  if (subtipos.length > 0) {
    line += `${supertipo ? " — " : " · "}${subtipos.join(" / ")}`;
  }
  return line;
}

export interface RarityStyle {
  label: string;
  color: string;
  glow: string;
  bg: string;
}

export const RARITY_STYLES: Record<string, RarityStyle> = {
  BRONCE: {
    label: "Bronce",
    color: "#CD7F45",
    glow: "rgba(205, 127, 69, 0.18)",
    bg: "rgba(205, 127, 69, 0.10)",
  },
  PLATA: {
    label: "Plata",
    color: "#CBD5E1",
    glow: "rgba(203, 213, 225, 0.16)",
    bg: "rgba(203, 213, 225, 0.09)",
  },
  ORO: {
    label: "Oro",
    color: "#D4AF37",
    glow: "rgba(212, 175, 55, 0.22)",
    bg: "rgba(212, 175, 55, 0.10)",
  },
  DIAMANTE: {
    label: "Diamante",
    color: "#67E8F9",
    glow: "rgba(103, 232, 249, 0.22)",
    bg: "rgba(103, 232, 249, 0.09)",
  },
  ESMERALDA: {
    label: "Esmeralda",
    color: "#34D399",
    glow: "rgba(52, 211, 153, 0.22)",
    bg: "rgba(52, 211, 153, 0.09)",
  },
};

export function rarityStyle(value: string | null): RarityStyle {
  return (value && RARITY_STYLES[value]) || {
    label: value ? titleCase(value) : "Sin rareza",
    color: "#9CA3AF",
    glow: "rgba(156, 163, 175, 0.12)",
    bg: "rgba(156, 163, 175, 0.08)",
  };
}
