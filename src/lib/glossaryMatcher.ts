import manualData from "@/data/manual-juego.json";
import { normalizeSearchText } from "@/lib/search";
import type { RuleEntry } from "@/types/lairen";

/** Entrada del glosario oficial, tal cual viene de `manual-juego.json`. */
export interface GlossaryEntry {
  id: string;
  title: string;
  content: string;
  keywords: string[];
  page: number;
}

/** Ocurrencia de una palabra clave dentro del texto de una carta. */
export interface GlossaryMatch {
  start: number;
  end: number;
  text: string;
  entry: GlossaryEntry;
}

/**
 * Términos genéricos que aparecen en casi todas las oraciones y que ensuciarían
 * la lectura si los subrayáramos. Se conservan en cambio las mecánicas, las
 * palabras clave de habilidad y las zonas específicas (Averno, Descarte,
 * Bóveda, Reino, etc.).
 */
const GENERIC_TERMS = new Set([
  "carta",
  "turno",
  "juego",
  "mano",
  "campo",
  "daño",
  "vida",
  "oro",
  "unidad",
  "orden",
  // Complementos igual de ruidosos en el texto de las cartas.
  "jugador",
  "jugador activo",
  "objetivo",
  "puedes",
  "coste",
  "coste adicional",
  "pagar",
  "jugar",
  "fuerza",
  "efecto",
  "efecto activado",
  "efecto disparado",
  "efecto de reemplazo",
  "efecto estatico",
  "fuente",
  "control",
  "controlador",
  "nombre",
  "ganar",
  "perdida de vida",
  "en juego o campo",
  "juego de cartas coleccionables",
  "palabra clave",
  "tipo de carta",
]);

/** Flexiones irregulares del español que no salen de las reglas `ar/er/ir`. */
const IRREGULAR_FORMS: Record<string, string[]> = {
  despertar: ["despierta", "despiertan", "despierte", "despiertes"],
  morir: ["muere", "mueren", "murió", "murieron", "muerta", "muertas", "muerto", "muertos"],
  prevenir: ["previene", "prevenido", "prevenida"],
  resonar: ["resuena", "resuenan"],
  condenado: ["condenada", "condenados", "condenadas"],
  derrotado: ["derrotada", "derrotados", "derrotadas"],
  envenenado: ["envenenada", "envenenados", "envenenadas"],
  sentencia: ["sentenciado", "sentenciada", "sentenciados", "sentenciadas"],
};

/** Variantes textuales y zonas que no figuran como título pero sí en las cartas. */
const EXTRA_ALIASES: Record<string, string> = {
  resgauardo: "glosario-resguardo",
  elige: "glosario-elige-1",
  boveda: "glosario-mazo-boveda",
  reino: "glosario-mazo-reino",
};

const VOWEL_CLASSES: Record<string, string> = {
  a: "[aáàâäã]",
  e: "[eéèêë]",
  i: "[iíìîï]",
  o: "[oóòôöõ]",
  u: "[uúùûü]",
};

function normalizeKey(value: string): string {
  return normalizeSearchText(value).replace(/\s+/g, " ");
}

/**
 * "Condenar Bóveda X" → "Condenar Bóveda"; "Destruir o morir" → dos términos;
 * "Copia (permanente)" → "Copia"; "Mezclar/Barajar" → dos términos.
 */
function baseTerms(title: string): string[] {
  const clean = title
    .replace(/\s*\([^)]*\)/g, " ")
    .replace(/\s+X$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  if (clean.includes("/")) return clean.split("/").map(normalizeKey);
  if (/\s+o\s+/.test(clean)) return clean.split(/\s+o\s+/).map(normalizeKey);
  return [normalizeKey(clean)];
}

/** Genera las formas verbales/flexivas probables de un término normalizado. */
function variantsFor(base: string): string[] {
  const words = base.split(" ");
  const forms = new Set<string>([base, `${base}s`]);
  const first = words[0];
  const firstForms = new Set<string>([first]);

  for (const extra of IRREGULAR_FORMS[first] ?? []) firstForms.add(extra);

  if (first.endsWith("ar") || first.endsWith("er") || first.endsWith("ir")) {
    const stem = first.slice(0, -2);
    firstForms.add(`${stem}a`); // Excavar → Excava
    firstForms.add(`${stem}as`);
    firstForms.add(`${stem}ado`);
    firstForms.add(`${stem}ada`);
    firstForms.add(`${stem}ados`);
    firstForms.add(`${stem}adas`);
    if (first.endsWith("ir") || first.endsWith("er")) {
      firstForms.add(`${stem}e`); // Interrumpir → Interrumpe
      firstForms.add(`${stem}es`);
      firstForms.add(`${stem}iendo`);
      firstForms.add(`${stem}ido`);
      firstForms.add(`${stem}ida`);
    }
  } else if (IRREGULAR_FORMS[first]) {
    for (const extra of IRREGULAR_FORMS[first]) firstForms.add(extra);
  }

  for (const form of firstForms) {
    forms.add([form, ...words.slice(1)].join(" "));
  }
  return [...forms];
}

const GLOSSARY_ENTRIES: GlossaryEntry[] = (manualData as RuleEntry[])
  .filter((entry) => entry.category === "glosario")
  .map(({ id, title, content, keywords, page }) => ({
    id,
    title,
    content,
    keywords,
    page,
  }));

const ENTRY_BY_ID = new Map(GLOSSARY_ENTRIES.map((entry) => [entry.id, entry]));

/** Forma superficial (normalizada) → definición oficial. */
const SURFACE_TO_ENTRY = new Map<string, GlossaryEntry>();

for (const entry of GLOSSARY_ENTRIES) {
  for (const base of baseTerms(entry.title)) {
    if (!base || GENERIC_TERMS.has(base)) continue;
    for (const variant of variantsFor(base)) {
      const key = normalizeKey(variant);
      if (key && !GENERIC_TERMS.has(key) && !SURFACE_TO_ENTRY.has(key)) {
        SURFACE_TO_ENTRY.set(key, entry);
      }
    }
  }
}

for (const [alias, id] of Object.entries(EXTRA_ALIASES)) {
  const entry = ENTRY_BY_ID.get(id);
  if (entry && !SURFACE_TO_ENTRY.has(alias)) SURFACE_TO_ENTRY.set(alias, entry);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Convierte una clave normalizada en patrón tolerante a acentos y espacios. */
function toPattern(key: string): string {
  return [...key]
    .map((char) => {
      if (VOWEL_CLASSES[char]) return VOWEL_CLASSES[char];
      if (char === " ") return "\\s+";
      return escapeRegex(char);
    })
    .join("");
}

/**
 * Una sola expresión regular compilada al cargar el módulo. Las alternativas se
 * ordenan de mayor a menor longitud para que "Condenar Bóveda" gane a
 * "Condenar" y "Aplastar" a formas más cortas. Los límites son Unicode-aware
 * (equivalente a `\b`, pero correcto con palabras acentuadas).
 */
const GLOSSARY_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}_])(?:${[...SURFACE_TO_ENTRY.keys()]
    .sort((a, b) => b.length - a.length)
    .map(toPattern)
    .join("|")})(?![\\p{L}_])`,
  "giu"
);

/**
 * Extrae todas las palabras clave del glosario presentes en un texto de carta.
 * Es síncrono, no asigna y reutiliza la regex precompilada: apto para cientos
 * de cartas renderizándose en el cliente.
 */
export function findGlossaryMatches(text: string): GlossaryMatch[] {
  if (!text) return [];

  const matches: GlossaryMatch[] = [];
  GLOSSARY_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = GLOSSARY_PATTERN.exec(text)) !== null) {
    const entry = SURFACE_TO_ENTRY.get(normalizeKey(match[0]));
    if (entry) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0],
        entry,
      });
    }
    if (match[0].length === 0) GLOSSARY_PATTERN.lastIndex += 1;
  }

  return matches;
}
