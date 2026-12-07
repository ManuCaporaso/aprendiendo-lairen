import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFParse } from "pdf-parse";
import type {
  PenaltyLevel,
  RuleCategory,
  RuleEntry,
} from "../src/types/lairen";

interface PageText {
  num: number;
  text: string;
}

const ROOT_DIR = process.cwd();
const PDFS_DIR = path.join(ROOT_DIR, "pdfs");
const OUT_DIR = path.join(ROOT_DIR, "src", "data");

async function resolvePdfPath(candidates: string[]): Promise<string> {
  for (const name of candidates) {
    const full = path.join(PDFS_DIR, name);
    try {
      await access(full);
      return full;
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    `No se encontró ninguno de los archivos esperados en /pdfs: ${candidates.join(", ")}`
  );
}

async function extractPages(pdfPath: string): Promise<PageText[]> {
  const buffer = await readFile(pdfPath);
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  await parser.destroy();
  return result.pages.map((p) => ({
    num: p.num,
    text: p.text.replace(/\r/g, ""),
  }));
}

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function isNoiseLine(rawLine: string): boolean {
  const line = rawLine.trim();
  if (!line) return false;
  if (/^\d+\s*\|\s*P[aá]gina$/i.test(line)) return true;
  if (/^P[aá]gina\s*\d+$/i.test(line)) return true;
  if (/^\[Page\s*\d+\]$/i.test(line)) return true;
  if (/^[•·.\s]*\d+$/.test(line) && line.length <= 4) return true;
  if (/^Última actualización\s*:/i.test(line)) return true;
  if (/^Índice$/i.test(line)) return true;
  return false;
}

function cleanPageLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/\t+/g, " ").replace(/[ ]{2,}/g, " ").trimEnd())
    .filter((line) => !isNoiseLine(line));
}

function formatParagraphs(rawLines: string[]): string {
  const cleaned = rawLines
    .map((l) => l.trim())
    .filter((l) => !isNoiseLine(l));

  const paragraphs: string[] = [];
  let current = "";

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed) paragraphs.push(trimmed);
    current = "";
  };

  for (const line of cleaned) {
    if (!line) {
      flush();
      continue;
    }

    const isBullet =
      /^(●|•|\*|-|[a-z]\)|[A-Z]\.|[0-9]+[.)]|\.)\s+/.test(line) ||
      /^(Importante|Muy Importante|MUY Importante|Ejemplo|Advertencia|Nota|Definición|Filosofía|Remedios|Ejemplos)\b/i.test(
        line
      );

    if (isBullet) {
      flush();
      current = line.startsWith(". ") ? `• ${line.slice(2)}` : line;
      continue;
    }

    if (!current) {
      current = line;
      continue;
    }

    if (current.endsWith("-")) {
      current = `${current.slice(0, -1)}${line}`;
    } else {
      current = `${current} ${line}`;
    }
  }
  flush();

  return paragraphs
    .join("\n\n")
    .replace(/\s+([,.;:?!])/g, "$1")
    .replace(/:\s+:/g, ":")
    .replace(/[ ]{2,}/g, " ")
    .trim();
}

const KEYWORD_SYNONYMS: Array<[RegExp, string[]]> = [
  [/derrumbar/i, ["milleo", "mill", "botar cartas", "descarte"]],
  [/sorpresivo/i, ["flash", "instantáneo", "instantaneo", "velocidad rápida"]],
  [/interrumpir/i, ["counter", "anular", "contrarrestar", "cancelar"]],
  [/cancelar/i, ["anular", "counter", "negar"]],
  [/averno/i, ["exilio", "remover", "fuera de juego", "condenar"]],
  [/condenar/i, ["exilio", "averno", "remover"]],
  [/descarte/i, ["cementerio", "graveyard", "tumba"]],
  [/agotar/i, ["tap", "girar", "oro", "pagar"]],
  [/desagotar/i, ["untap", "enderezar"]],
  [/ficha/i, ["token", "tokens"]],
  [/mezclar|barajar/i, ["shuffle", "mazo"]],
  [/mulligan/i, ["mano inicial", "reemplazo", "robar 7"]],
  [/supervivencia/i, ["5 vidas", "cinco vidas", "vida baja", "estado supervivencia"]],
  [/pila/i, ["stack", "prioridad", "respuesta", "resolver"]],
  [/prioridad/i, ["pila", "turno", "jugador activo", "ventana"]],
  [/pir[aá]mide|escal[oó]n/i, ["capas", "layers", "interacciones persistentes"]],
  [/reino/i, ["mazo principal", "deck", "45", "60", "4 copias"]],
  [/b[oó]veda/i, ["tesoros", "15 cartas", "30 puntos", "oro"]],
  [/sidedeck|sideboard/i, ["banquillo", "7 cartas", "cambio de mazo"]],
  [/juego lento|demorar/i, ["slow play", "tiempo", "reloj", "stalling"]],
  [/efectos olvidados/i, ["missed trigger", "disparo olvidado"]],
  [/arrollar/i, ["trample", "daño sobrante"]],
  [/letal/i, ["deathtouch", "toque mortal"]],
  [/indestructible/i, ["no puede ser destruido"]],
  [/protecci[oó]n/i, ["hexproof", "shroud", "objetivo"]],
  [/resguardo/i, ["ward", "coste adicional objetivo"]],
  [/frenes[ií]/i, ["haste", "prisa", "atacar primer turno"]],
  [/despertar/i, ["habilidad activada", "unidad", "coste"]],
  [/tesoro/i, ["oro", "mana", "recurso", "revelar"]],
  [/ronda/i, ["suizo", "swiss", "35 minutos", "turnos extras", "top"]],
];

function buildKeywords(
  title: string,
  content: string,
  extra: string[] = []
): string[] {
  const bag = new Set<string>(extra.map((k) => k.toLowerCase()));
  const titleWords = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  for (const w of titleWords) bag.add(w);

  const combined = `${title} ${content.slice(0, 400)}`;
  for (const [pattern, synonyms] of KEYWORD_SYNONYMS) {
    if (!pattern.test(combined)) continue;
    // "Averno → exilio" sólo aplica cuando la entrada habla del Averno o de Condenar,
    // no cuando menciona el Averno de pasada (ej. la palabra clave Purgar).
    if (pattern.source === "averno" && !/averno|condenar/i.test(title)) continue;
    for (const s of synonyms) bag.add(s.toLowerCase());
  }

  return Array.from(bag).slice(0, 14);
}

// ---------------------------------------------------------------------------
// 1. PARSEO DEL MANUAL OFICIAL (manual-juego.json)
// ---------------------------------------------------------------------------

interface AnchorSpec {
  id: string;
  title: string;
  category: RuleCategory;
  sectionNumber?: string;
  startPage: number;
  endPage: number;
  startMatch: RegExp;
  endMatch?: RegExp;
  isFrequent?: boolean;
  extraKeywords?: string[];
}

const MANUAL_SECTIONS: AnchorSpec[] = [
  {
    id: "manual-que-es-lairen",
    title: "¿Qué es Lairen: La historia?",
    category: "fundamentos",
    startPage: 4,
    endPage: 4,
    startMatch: /^¿Qué es Lairen: La historia\?/i,
    endMatch: /^¿Cómo se juega Lairen: La historia\?/i,
    extraKeywords: ["introducción", "general", "historia", "objetivo"],
  },
  {
    id: "manual-preparacion-juego",
    title: "Preparación de Juego - Formato Dominación",
    category: "fundamentos",
    startPage: 4,
    endPage: 5,
    startMatch: /^Preparación de Juego\s*-\s*Formato Dominación/i,
    endMatch: /^¿Qué es un Mulligan\?/i,
    extraKeywords: ["comienzo", "inicio", "7 cartas", "mazo"],
  },
  {
    id: "manual-mulligan",
    title: "¿Qué es un Mulligan?",
    category: "fundamentos",
    startPage: 5,
    endPage: 5,
    startMatch: /^¿Qué es un Mulligan\?/i,
    endMatch: /^Comenzando el juego\.?$/i,
    isFrequent: true,
    extraKeywords: ["mano inicial", "reemplazo", "robar 7", "fondo del reino"],
  },
  {
    id: "manual-comenzando-el-juego",
    title: "Comenzando el juego y Condiciones de Victoria",
    category: "fundamentos",
    startPage: 5,
    endPage: 6,
    startMatch: /^Comenzando el juego\.?$/i,
    endMatch: /^Armado de Mazos$/i,
    extraKeywords: ["20 vidas", "ganar", "perder", "robar", "condición de victoria"],
  },
  {
    id: "manual-armado-de-mazos",
    title: "Armado de Mazos (Reino, Bóveda, Subtipos y Sidedeck)",
    category: "fundamentos",
    startPage: 6,
    endPage: 7,
    startMatch: /^Armado de Mazos$/i,
    endMatch: /^Estructura de un turno$/i,
    isFrequent: true,
    extraKeywords: ["45 a 60", "15 tesoros", "30 puntos", "4 copias", "2 subtipos", "sidedeck", "7 cartas"],
  },
  {
    id: "manual-estructura-turno",
    title: "Estructura de un turno",
    category: "fases-turno",
    startPage: 7,
    endPage: 7,
    startMatch: /^Estructura de un turno$/i,
    endMatch: /^1\.\s*Fase de Recargo/i,
    extraKeywords: ["fases", "jugador activo", "prioridad", "orden del turno"],
  },
  {
    id: "fase-1-recargo",
    title: "1. Fase de Recargo",
    category: "fases-turno",
    sectionNumber: "1",
    startPage: 7,
    endPage: 8,
    startMatch: /^1\.\s*Fase de Recargo/i,
    endMatch: /^2\.\s*Fase de Revelación/i,
    extraKeywords: ["7 o más tesoros", "desagotar", "zona de formación", "inicio de turno"],
  },
  {
    id: "fase-2-revelacion",
    title: "2. Fase de Revelación",
    category: "fases-turno",
    sectionNumber: "2",
    startPage: 8,
    endPage: 8,
    startMatch: /^2\.\s*Fase de Revelación/i,
    endMatch: /^3\.\s*Fase de Robo/i,
    extraKeywords: ["bóveda", "6 o menos tesoros", "revelar tesoro", "reserva"],
  },
  {
    id: "fase-3-robo",
    title: "3. Fase de Robo",
    category: "fases-turno",
    sectionNumber: "3",
    startPage: 8,
    endPage: 8,
    startMatch: /^3\.\s*Fase de Robo/i,
    endMatch: /^4\.\s*Primera Fase central/i,
    extraKeywords: ["robar carta", "primer turno", "reino"],
  },
  {
    id: "fase-4-primera-central",
    title: "4. Primera Fase Central",
    category: "fases-turno",
    sectionNumber: "4",
    startPage: 8,
    endPage: 8,
    startMatch: /^4\.\s*Primera Fase central/i,
    endMatch: /^5\.\s*Fase de Combate/i,
    extraKeywords: ["jugar órdenes", "unidades", "monumentos", "armas", "acciones"],
  },
  {
    id: "fase-5-combate",
    title: "5. Fase de Combate (Atacantes, Bloqueadores y Daño)",
    category: "fases-turno",
    sectionNumber: "5",
    startPage: 8,
    endPage: 11,
    startMatch: /^5\.\s*Fase de Combate/i,
    endMatch: /^6\.\s*Segunda Fase central/i,
    isFrequent: true,
    extraKeywords: ["atacar", "bloquear", "asignación de daño", "sorpresivo", "subfases"],
  },
  {
    id: "fase-6-segunda-central",
    title: "6. Segunda Fase Central",
    category: "fases-turno",
    sectionNumber: "6",
    startPage: 11,
    endPage: 11,
    startMatch: /^6\.\s*Segunda Fase central/i,
    endMatch: /^7\.\s*Fase Final/i,
    extraKeywords: ["post combate", "jugar órdenes", "main phase 2"],
  },
  {
    id: "fase-7-final",
    title: "7. Fase Final",
    category: "fases-turno",
    sectionNumber: "7",
    startPage: 11,
    endPage: 11,
    startMatch: /^7\.\s*Fase Final/i,
    endMatch: /^8\.\s*Fase de Purificación/i,
    extraKeywords: ["end step", "al inicio de la próxima fase final"],
  },
  {
    id: "fase-8-purificacion",
    title: "8. Fase de Purificación",
    category: "fases-turno",
    sectionNumber: "8",
    startPage: 12,
    endPage: 12,
    startMatch: /^8\.\s*Fase de Purificación/i,
    endMatch: /^Zonas de juego$/i,
    extraKeywords: ["cleanup", "7 cartas en mano", "descartar", "quitar daño", "hasta el final del turno"],
  },
  {
    id: "zonas-campo-en-juego",
    title: "Zonas de juego: Campo (En Juego)",
    category: "zonas-cartas",
    startPage: 12,
    endPage: 13,
    startMatch: /^Zonas de juego$/i,
    endMatch: /^FUERA DE JUEGO:?$/i,
    extraKeywords: ["zona de formación", "zona de combate", "reserva", "tesoros agotados"],
  },
  {
    id: "zonas-fuera-de-juego",
    title: "Zonas de juego: Fuera de Juego (Reino, Bóveda, Pila, Descarte, Averno)",
    category: "zonas-cartas",
    startPage: 13,
    endPage: 15,
    startMatch: /^FUERA DE JUEGO:?$/i,
    endMatch: /^Composición de la carta$/i,
    extraKeywords: ["reino", "bóveda", "pila", "descarte", "averno", "mano"],
  },
  {
    id: "tipo-carta-tesoro",
    title: "Tipo de carta: Tesoro",
    category: "zonas-cartas",
    startPage: 16,
    endPage: 18,
    startMatch: /^Tesoro$/i,
    endMatch: /^Unidad$/i,
    extraKeywords: ["oro", "bóveda", "valor de tesoro", "tesoro genérico", "permanente"],
  },
  {
    id: "tipo-carta-unidad",
    title: "Tipo de carta: Unidad",
    category: "zonas-cartas",
    startPage: 18,
    endPage: 19,
    startMatch: /^Unidad$/i,
    endMatch: /^Acción$/i,
    extraKeywords: ["fuerza", "resistencia", "atacar", "bloquear", "permanente"],
  },
  {
    id: "tipo-carta-accion",
    title: "Tipo de carta: Acción y Acción Rápida",
    category: "zonas-cartas",
    startPage: 19,
    endPage: 20,
    startMatch: /^Acción$/i,
    endMatch: /^Monumento$/i,
    extraKeywords: ["acción rápida", "sorpresivo", "instantáneo", "orden"],
  },
  {
    id: "tipo-carta-monumento",
    title: "Tipo de carta: Monumento",
    category: "zonas-cartas",
    startPage: 20,
    endPage: 20,
    startMatch: /^Monumento$/i,
    endMatch: /^Escenario$/i,
    extraKeywords: ["permanente", "habilidades", "campo"],
  },
  {
    id: "tipo-carta-escenario",
    title: "Tipo de carta: Escenario",
    category: "zonas-cartas",
    startPage: 20,
    endPage: 21,
    startMatch: /^Escenario$/i,
    endMatch: /^Arma$/i,
    extraKeywords: ["duración", "no permanente", "zona exclusiva"],
  },
  {
    id: "tipo-carta-arma",
    title: "Tipo de carta: Arma",
    category: "zonas-cartas",
    startPage: 21,
    endPage: 22,
    startMatch: /^Arma$/i,
    endMatch: /^Aclaraciones generales sobre las cartas$/i,
    extraKeywords: ["equipar", "lucha", "declarar luchadores", "permanente"],
  },
  {
    id: "cartas-aclaraciones-generales",
    title: "Aclaraciones generales sobre las cartas",
    category: "zonas-cartas",
    startPage: 22,
    endPage: 23,
    startMatch: /^Aclaraciones generales sobre las cartas$/i,
    endMatch: /^Interacciones entre jugadores\./i,
    extraKeywords: ["objetivo", "copia", "permanente", "propiedades"],
  },
  {
    id: "pila-como-jugar-orden",
    title: "Interacciones entre jugadores y cómo jugar una orden",
    category: "pila-prioridad",
    startPage: 23,
    endPage: 23,
    startMatch: /^Interacciones entre jugadores\./i,
    endMatch: /^La Pila$/i,
    extraKeywords: ["orden", "lanzar carta", "pagar coste"],
  },
  {
    id: "pila-la-pila",
    title: "La Pila",
    category: "pila-prioridad",
    startPage: 23,
    endPage: 24,
    startMatch: /^La Pila$/i,
    endMatch: /^¿Qué implica tener prioridad de juego\?$/i,
    isFrequent: true,
    extraKeywords: ["stack", "lifo", "resolver", "apilar", "respuesta"],
  },
  {
    id: "pila-prioridad-de-juego",
    title: "¿Qué implica tener prioridad de juego?",
    category: "pila-prioridad",
    startPage: 24,
    endPage: 29,
    startMatch: /^¿Qué implica tener prioridad de juego\?$/i,
    endMatch: /^Eventos basados en estado$/i,
    isFrequent: true,
    extraKeywords: ["prioridad", "ceder prioridad", "ventana", "jugador activo", "orden de resolución"],
  },
  {
    id: "pila-eventos-basados-en-estado",
    title: "Eventos basados en estado",
    category: "pila-prioridad",
    startPage: 29,
    endPage: 29,
    startMatch: /^Eventos basados en estado$/i,
    endMatch: /^Habilidades$/i,
    extraKeywords: ["state-based", "0 vidas", "daño letal", "resistencia 0", "realeza"],
  },
  {
    id: "pila-habilidades",
    title: "Habilidades (Estáticas, Disparadas, Activadas y Generadoras de Oro)",
    category: "pila-prioridad",
    startPage: 29,
    endPage: 33,
    startMatch: /^Habilidades$/i,
    endMatch: /^Condiciones y costes\./i,
    extraKeywords: ["estática", "disparada", "activada", "generadora de oro", "siempre que"],
  },
  {
    id: "pila-condiciones-y-costes",
    title: "Condiciones y costes (Adicionales, Coste X y Reducciones)",
    category: "pila-prioridad",
    startPage: 33,
    endPage: 35,
    startMatch: /^Condiciones y costes\./i,
    endMatch: /^Destrucción y Muerte$/i,
    extraKeywords: ["coste de activación", "coste adicional", "coste x", "reducción de coste"],
  },
  {
    id: "pila-destruccion-y-muerte",
    title: "Destrucción y Muerte",
    category: "pila-prioridad",
    startPage: 35,
    endPage: 36,
    startMatch: /^Destrucción y Muerte$/i,
    endMatch: /^Daño,\s*-X\/-X y contadores$/i,
    extraKeywords: ["morir", "destruir", "indestructible", "descarte"],
  },
  {
    id: "pila-dano-y-contadores",
    title: "Daño, -X/-X y contadores",
    category: "pila-prioridad",
    startPage: 36,
    endPage: 36,
    startMatch: /^Daño,\s*-X\/-X y contadores$/i,
    endMatch: /^Acumulación de habilidades$/i,
    extraKeywords: ["contadores +1/+1", "-1/-1", "daño letal", "resistencia"],
  },
  {
    id: "pila-acumulacion-habilidades",
    title: "Acumulación de habilidades",
    category: "pila-prioridad",
    startPage: 37,
    endPage: 37,
    startMatch: /^Acumulación de habilidades$/i,
    endMatch: /^Pirámide de Interacciones de Juego$/i,
    extraKeywords: ["habilidades acumulables", "apoyo", "furia", "dureza", "oler sangre"],
  },
  {
    id: "piramide-introduccion-y-principios",
    title: "Pirámide de Interacciones de Juego (Principios y Funcionamiento)",
    category: "piramide",
    startPage: 38,
    endPage: 47,
    startMatch: /^Pirámide de Interacciones de Juego$/i,
    endMatch: /^1\.\s*Base de la Pirámide$/i,
    isFrequent: true,
    extraKeywords: ["capas", "layers", "interacciones persistentes", "orden cronológico", "doble verificación"],
  },
  {
    id: "manual-regla-importante",
    title: "Regla importante: El texto de la carta prevalece",
    category: "fundamentos",
    startPage: 47,
    endPage: 47,
    startMatch: /^Regla importante$/i,
    endMatch: /^Glosario$/i,
    extraKeywords: ["regla de oro", "carta contradice regla", "consigna"],
  },
];

function extractManualSectionContent(
  pages: PageText[],
  spec: AnchorSpec
): string {
  const collected: string[] = [];
  let capturing = false;
  let stopped = false;

  for (let p = spec.startPage; p <= spec.endPage; p++) {
    const page = pages[p - 1];
    if (!page) continue;
    const lines = cleanPageLines(page.text);

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!capturing) {
        if (spec.startMatch.test(line)) {
          capturing = true;
        }
        continue;
      }
      if (spec.endMatch && spec.endMatch.test(line)) {
        stopped = true;
        break;
      }
      collected.push(rawLine);
    }
    if (stopped) break;
  }

  return formatParagraphs(collected);
}

function buildPyramidEntries(pages: PageText[]): RuleEntry[] {
  // Extraemos los 10 escalones + Base directamente de págs 40-42 + principios clave de pág 47
  const p40to42 = [40, 41, 42]
    .flatMap((n) => cleanPageLines(pages[n - 1]?.text ?? ""))
    .map((l) => l.trim());

  const stepSpecs: Array<{
    id: string;
    sectionNumber: string;
    title: string;
    startRe: RegExp;
    endRe: RegExp;
    page: number;
    areaNote: string;
    extraKeywords: string[];
  }> = [
    {
      id: "piramide-base",
      sectionNumber: "Base",
      title: "Base de la Pirámide — Propiedades Originarias",
      startRe: /^1\.\s*Base de la Pirámide$/i,
      endRe: /^2\.\s*Área de interacción general de propiedades$/i,
      page: 40,
      areaNote: "Base (Default)",
      extraKeywords: ["carta impresa", "fichas", "propiedades originarias"],
    },
    {
      id: "piramide-escalon-1",
      sectionNumber: "1",
      title: "1º Escalón — Copias (Área Roja)",
      startRe: /^a\.\s*Primer escalón$/i,
      endRe: /^b\.\s*Segundo escalón$/i,
      page: 41,
      areaNote: "Área Roja (Propiedades)",
      extraKeywords: ["copiar", "copia", "propiedades originarias"],
    },
    {
      id: "piramide-escalon-2",
      sectionNumber: "2",
      title: "2º Escalón — Cambio de Control (Área Roja)",
      startRe: /^b\.\s*Segundo escalón$/i,
      endRe: /^c\.\s*Tercer escalón$/i,
      page: 41,
      areaNote: "Área Roja (Propiedades)",
      extraKeywords: ["controlador", "toma el control", "robar permanente"],
    },
    {
      id: "piramide-escalon-3",
      sectionNumber: "3",
      title: "3º Escalón — Otras Propiedades (Área Roja)",
      startRe: /^c\.\s*Tercer escalón$/i,
      endRe: /^d\.\s*Cuarto escalón$/i,
      page: 41,
      areaNote: "Área Roja (Propiedades)",
      extraKeywords: ["nombre", "coste de oro", "caja de texto"],
    },
    {
      id: "piramide-escalon-4",
      sectionNumber: "4",
      title: "4º Escalón — Tipificación: Supertipo, Tipo y Subtipo (Área Roja)",
      startRe: /^d\.\s*Cuarto escalón$/i,
      endRe: /^e\.\s*Quinto escalón$/i,
      page: 41,
      areaNote: "Área Roja (Propiedades)",
      extraKeywords: ["supertipo", "tipo", "subtipo", "realeza", "monumento"],
    },
    {
      id: "piramide-escalon-5",
      sectionNumber: "5",
      title: "5º Escalón — Agregar o Quitar Habilidades (Área Roja)",
      startRe: /^e\.\s*Quinto escalón$/i,
      endRe: /^3\.\s*Área de interacción general de atributos$/i,
      page: 41,
      areaNote: "Área Roja (Propiedades)",
      extraKeywords: ["naturalizar", "ganar habilidad", "perder habilidades"],
    },
    {
      id: "piramide-escalon-6",
      sectionNumber: "6",
      title: "6º Escalón — Definición de Atributos (Área Azul)",
      startRe: /^a\.\s*Sexto escalón$/i,
      endRe: /^b\.\s*Séptimo escalón$/i,
      page: 41,
      areaNote: "Área Azul (Atributos)",
      extraKeywords: ["definir fuerza", "definir resistencia", "asterisco"],
    },
    {
      id: "piramide-escalon-7",
      sectionNumber: "7",
      title: "7º Escalón — Fijar Fuerza y Resistencia (Área Azul)",
      startRe: /^b\.\s*Séptimo escalón$/i,
      endRe: /^c\.\s*Octavo escalón$/i,
      page: 41,
      areaNote: "Área Azul (Atributos)",
      extraKeywords: ["fijar valores", "se vuelve 5/5", "fuerza fija"],
    },
    {
      id: "piramide-escalon-8",
      sectionNumber: "8",
      title: "8º Escalón — Modificar Atributos +/- sin Contadores (Área Azul)",
      startRe: /^c\.\s*Octavo escalón$/i,
      endRe: /^d\.\s*Noveno escalón$/i,
      page: 42,
      areaNote: "Área Azul (Atributos)",
      extraKeywords: ["+1/+1", "-1/-1", "bonificador", "modificador"],
    },
    {
      id: "piramide-escalon-9",
      sectionNumber: "9",
      title: "9º Escalón — Modificar Atributos con Contadores (Área Azul)",
      startRe: /^d\.\s*Noveno escalón$/i,
      endRe: /^e\.\s*Décimo escalón$/i,
      page: 42,
      areaNote: "Área Azul (Atributos)",
      extraKeywords: ["contadores +1/+1", "contadores -1/-1"],
    },
    {
      id: "piramide-escalon-10",
      sectionNumber: "10",
      title: "10º Escalón — Intercambiar Fuerza y Resistencia (Área Azul)",
      startRe: /^e\.\s*Décimo escalón$/i,
      endRe: /^La doble verificación de la Pirámide$/i,
      page: 42,
      areaNote: "Área Azul (Atributos)",
      extraKeywords: ["intercambiar", "invertir fuerza y resistencia"],
    },
  ];

  const entries: RuleEntry[] = [];
  for (const step of stepSpecs) {
    let cap = false;
    const lines: string[] = [];
    for (const line of p40to42) {
      if (!cap) {
        if (step.startRe.test(line)) cap = true;
        continue;
      }
      if (step.endRe.test(line)) break;
      lines.push(line);
    }
    const body = formatParagraphs(lines);
    const content = `${step.areaNote}\n\n${body}`;
    entries.push({
      id: step.id,
      source: "manual",
      category: "piramide",
      sectionNumber: step.sectionNumber,
      title: step.title,
      content,
      keywords: buildKeywords(step.title, content, [
        "pirámide",
        "escalón",
        step.areaNote.toLowerCase(),
        ...step.extraKeywords,
      ]),
      page: step.page,
    });
  }

  // Anexamos la doble verificación y los 5 principios clave de la pág 42 y 47 a piramide-introduccion-y-principios
  return entries;
}

const GLOSSARY_NON_TERM_PREFIXES = new Set([
  "importante",
  "muy importante",
  "ejemplo",
  "ejemplos",
  "aclaración",
  "aclaracion",
  "nota",
  "advertencia",
  "última actualización",
  "ultima actualizacion",
  "habilidades estáticas acumulables",
  "habilidades estáticas que si se acumulan",
  "habilidades estáticas que sí se acumulan",
]);

function parseGlossary(pages: PageText[]): RuleEntry[] {
  const entries: RuleEntry[] = [];
  let currentTitle: string | null = null;
  let currentPage = 48;
  let currentLines: string[] = [];
  const usedIds = new Set<string>();

  const flush = () => {
    if (!currentTitle) return;
    let title = currentTitle.replace(/\s+/g, " ").trim();
    if (title.endsWith(":")) title = title.slice(0, -1).trim();

    let content = formatParagraphs(currentLines).replace(/^:\s*/, "").trim();
    if (!content) return;

    // Curación manual garantizada (DATA_SCHEMA.md, punto 5): la definición impresa
    // de "Supervivencia" es una sola frase; se enriquece con la entrada relacionada
    // "En Supervivencia" para que la búsqueda nunca devuelva texto cortado.
    if (/^supervivencia$/i.test(title)) {
      content = `${content}\n\nSe aplica mientras el jugador tenga 5 vidas o menos. Relaciónalo con «En Supervivencia», palabra clave de efecto de reemplazo que opera en esa misma condición.`;
    }

    let id = `glosario-${slugify(title)}`;
    if (usedIds.has(id)) {
      id = `${id}-p${currentPage}`;
    }
    usedIds.add(id);

    const isFrequent = /^(sorpresivo|supervivencia|en supervivencia|despertar|prioridad|la pila|mulligan|agotar|desagotar|arrollar|letal|resguardo)$/i.test(
      title
    );

    entries.push({
      id,
      source: "manual",
      category: "glosario",
      title,
      content,
      keywords: buildKeywords(title, content, ["glosario", "definición", "palabra clave"]),
      page: currentPage,
      ...(isFrequent ? { isFrequent: true } : {}),
    });
  };

  let inGlossary = false;
  for (let p = 48; p <= 76; p++) {
    const page = pages[p - 1];
    if (!page) continue;
    const lines = cleanPageLines(page.text);

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!inGlossary) {
        if (/^Glosario$/i.test(line)) {
          inGlossary = true;
        }
        continue;
      }
      if (!line) {
        currentLines.push("");
        continue;
      }

      // Detectar término del glosario: "Término: descripción" o "Término : : descripción"
      const m = line.match(
        /^([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚáéíóúñÑ0-9\s\-\/"'“”()]{1,46}?)\s*:\s*(?::\s*)?(.*)$/
      );
      if (m) {
        const candidateTitle = m[1].trim();
        const norm = candidateTitle.toLowerCase();
        const looksLikeBullet = /^[●•*.\-]/.test(line);
        const startsLowerAfterColon = candidateTitle.split(/\s+/).length > 6;

        if (
          !looksLikeBullet &&
          !startsLowerAfterColon &&
          !GLOSSARY_NON_TERM_PREFIXES.has(norm)
        ) {
          flush();
          currentTitle = candidateTitle;
          currentPage = p;
          currentLines = m[2] ? [m[2]] : [];
          continue;
        }
      }

      if (currentTitle) {
        currentLines.push(rawLine);
      }
    }
  }
  flush();

  return entries;
}

function parseManual(pages: PageText[]): RuleEntry[] {
  const entries: RuleEntry[] = [];

  for (const spec of MANUAL_SECTIONS) {
    let content = extractManualSectionContent(pages, spec);

    // Para pirámide-introduccion-y-principios, enriquecer con "La doble verificación",
    // "Otras interacciones" (pág 42) y los "5 Principios clave" (pág 47)
    if (spec.id === "piramide-introduccion-y-principios") {
      const p42Lines = cleanPageLines(pages[41]?.text ?? "").map((l) => l.trim());
      const p47Lines = cleanPageLines(pages[46]?.text ?? "").map((l) => l.trim());

      const extractSlice = (arr: string[], startRe: RegExp, endRe: RegExp) => {
        let on = false;
        const out: string[] = [];
        for (const l of arr) {
          if (!on) {
            if (startRe.test(l)) {
              on = true;
              out.push(l);
            }
            continue;
          }
          if (endRe.test(l)) break;
          out.push(l);
        }
        return formatParagraphs(out);
      };

      const doubleCheck = extractSlice(
        p42Lines,
        /^La doble verificación de la Pirámide$/i,
        /^Un ejemplo de su funcionamiento$/i
      );
      const principles = extractSlice(
        p47Lines,
        /^Principios clave$/i,
        /^Regla importante$/i
      );

      content = [content, doubleCheck, principles].filter(Boolean).join("\n\n");
    }

    if (!content) {
      throw new Error(`Sección vacía en Manual: ${spec.id}`);
    }

    // Curación manual: la Segunda Fase Central del manual dice sólo
    // "Funciona igual que la Primera Fase Central". Se explicita el recordatorio
    // para que la consulta rápida en mesa sea autosuficiente.
    if (spec.id === "fase-6-segunda-central") {
      content = `${content}\n\nRecordatorio: rige la misma prioridad (el Jugador Activo actúa primero) y las mismas restricciones: órdenes y permanentes sólo con la pila vacía, mientras las Acciones Rápidas y las habilidades pueden usarse en cualquier momento.`;
    }

    entries.push({
      id: spec.id,
      source: "manual",
      category: spec.category,
      ...(spec.sectionNumber ? { sectionNumber: spec.sectionNumber } : {}),
      title: spec.title,
      content,
      keywords: buildKeywords(spec.title, content, spec.extraKeywords ?? []),
      page: spec.startPage,
      ...(spec.isFrequent ? { isFrequent: true } : {}),
    });
  }

  entries.push(...buildPyramidEntries(pages));
  entries.push(...parseGlossary(pages));

  return entries;
}

// ---------------------------------------------------------------------------
// 2. PARSEO DE REGLAS DE TORNEO E INFRACCIONES (reglas-torneo.json)
// ---------------------------------------------------------------------------

function normalizePenalty(text: string): PenaltyLevel {
  const t = text.toLowerCase();
  if (/expulsi[oó]n\s+permanente/.test(t)) {
    return "Descalificación y Expulsión Permanente";
  }
  if (/descalificaci[oó]n/.test(t)) {
    return "Descalificación";
  }
  if (/game\s*loss|p[eé]rdida\s+de\s+juego/.test(t)) {
    return "Game Loss";
  }
  if (/warning|advertencia/.test(t)) {
    return "Warning";
  }
  if (/sin\s+penalizaci[oó]n/.test(t)) {
    return "Sin penalización";
  }
  return null;
}

const FREQUENT_TOURNAMENT_SECTIONS = new Set([
  "2.3",
  "2.4",
  "4.1",
  "5.4",
  "6.1",
  "6.2",
  "6.3",
  "7.2",
]);

const FREQUENT_INFRACTION_SECTIONS = new Set(["2.1", "2.3", "3.3", "3.7"]);

function parseTorneoPart1(pages: PageText[]): RuleEntry[] {
  const entries: RuleEntry[] = [];

  // Introducción (págs 4-5)
  const introLines: string[] = [];
  for (let p = 4; p <= 5; p++) {
    for (const raw of cleanPageLines(pages[p - 1]?.text ?? "")) {
      const t = raw.trim();
      if (/^Introducción$/i.test(t) && introLines.length === 0) continue;
      introLines.push(raw);
    }
  }
  const introContent = formatParagraphs(introLines);
  entries.push({
    id: "torneo-introduccion",
    source: "torneo",
    category: "reglas-torneo",
    sectionNumber: "0",
    title: "Introducción a las Reglas de Torneo",
    content: introContent,
    keywords: buildKeywords("Introducción a las Reglas de Torneo", introContent, [
      "cdj",
      "torneos casuales",
      "torneos oficiales",
    ]),
    page: 4,
  });

  // Secciones 1.1 a 7.3 (págs 6-37)
  let currentNum: string | null = null;
  let currentTitle = "";
  let currentPage = 6;
  let currentLines: string[] = [];
  let currentChapter = "";

  const flush = () => {
    if (!currentNum) return;
    let content = formatParagraphs(currentLines);

    // Curación estructurada para la Tabla de Rondas Suizas 7.2 (pág 36-37)
    if (currentNum === "7.2") {
      content = [
        "Cantidad de rondas suizas y llave de eliminación directa según jugadores inscriptos:",
        "• 6–8 jugadores: 3 rondas de Suizo | Sin llave de eliminación",
        "• 9–16 jugadores: 4 rondas de Suizo | Top 4",
        "• 17–32 jugadores: 5 rondas de Suizo | Top 8",
        "• 33–64 jugadores: 6 rondas de Suizo | Top 8",
        "• 65–128 jugadores: 7 rondas de Suizo | Top 8",
        "• 129–256 jugadores: 8 rondas de Suizo | Top 8",
        "• 257–512 jugadores: 9 rondas de Suizo | Top 8",
        "• 513–1024 jugadores: 10 rondas de Suizo | Top 8",
      ].join("\n\n");
    }

    if (!content) return;
    const titleClean = currentTitle.replace(/\s+/g, " ").trim();
    const fullTitle = `${currentNum} ${titleClean}`;
    const id = `torneo-${currentNum.replace(/\./g, "-")}-${slugify(titleClean)}`;

    entries.push({
      id,
      source: "torneo",
      category: "reglas-torneo",
      sectionNumber: currentNum,
      title: fullTitle,
      content,
      keywords: buildKeywords(fullTitle, content, [
        currentChapter.toLowerCase(),
        "torneo",
      ]),
      page: currentPage,
      ...(FREQUENT_TOURNAMENT_SECTIONS.has(currentNum) ? { isFrequent: true } : {}),
    });
  };

  for (let p = 6; p <= 37; p++) {
    const page = pages[p - 1];
    if (!page) continue;
    const lines = cleanPageLines(page.text);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        currentLines.push("");
        continue;
      }

      // Detectar título de capítulo mayor: "1. Fundamentos de torneos", "6. Reglas..."
      const chapMatch = line.match(/^([1-7])\.\s+([A-ZÁÉÍÓÚÑ].+)$/);
      if (chapMatch && !/^\d+\.\d+/.test(line)) {
        currentChapter = chapMatch[2].trim();
        // Si el capítulo sigue en la próxima línea (ej. "6. Reglas de torneos Construidos – Formato" / "Dominación")
        if (i + 1 < lines.length && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+$/.test(lines[i + 1].trim())) {
          i++;
        }
        continue;
      }

      // Detectar subsección: "1.1 Tipos de torneos", "6.2 Restricciones..."
      const subMatch = line.match(/^([1-7]\.\d{1,2})\s+(.+)$/);
      if (subMatch) {
        const nextNum = subMatch[1];
        let nextTitle = subMatch[2].trim();
        // Algunos títulos se parten en dos líneas (ej. 1.11)
        if (
          i + 1 < lines.length &&
          nextNum === "1.11" &&
          /^Oficiales$/i.test(lines[i + 1].trim())
        ) {
          nextTitle = `${nextTitle} ${lines[i + 1].trim()}`;
          i++;
        }

        flush();
        currentNum = nextNum;
        currentTitle = nextTitle;
        currentPage = p;
        currentLines = [];
        continue;
      }

      if (currentNum) {
        currentLines.push(lines[i]);
      }
    }
  }
  flush();

  return entries;
}

function parseInfraccionesPart2(pages: PageText[]): RuleEntry[] {
  const entries: RuleEntry[] = [];

  // Sección general introductoria (págs 39-40)
  const filoLines: string[] = [];
  for (let p = 39; p <= 40; p++) {
    for (const raw of cleanPageLines(pages[p - 1]?.text ?? "")) {
      const t = raw.trim();
      if (/^(GUÍA DE PROCEDIMIENTOS|DE LAIREN|INTRODUCCIÓN|1\.\s*FILOSOFÍA GENERAL)$/i.test(t)) {
        continue;
      }
      filoLines.push(raw);
    }
  }
  const filoContent = formatParagraphs(filoLines);
  entries.push({
    id: "inf-1-filosofia-general",
    source: "infracciones",
    category: "sanciones",
    sectionNumber: "1",
    title: "1. Filosofía General de Infracciones",
    penalty: null,
    content: filoContent,
    keywords: buildKeywords("Filosofía General de Infracciones", filoContent, [
      "jueces",
      "penalizaciones",
      "arbitraje",
    ]),
    page: 39,
  });

  // Secciones 1.1 a 4.8 (págs 41-69)
  let currentNum: string | null = null;
  let currentTitle = "";
  let currentPenalty: PenaltyLevel = null;
  let currentPage = 41;
  let currentLines: string[] = [];
  let awaitingPenaltyLine = false;

  const flush = () => {
    if (!currentNum) return;
    const cleanTitle = currentTitle.replace(/\s+/g, " ").trim();
    const content = formatParagraphs(currentLines);
    if (!content) return;

    // Normalizar el typo del PDF en pág 65 donde 4.5 Soborno aparece numerado como 4.4
    let secNum = currentNum;
    if (secNum === "4.4" && /Soborno/i.test(cleanTitle)) {
      secNum = "4.5";
    }

    const title = `${secNum}. ${cleanTitle}`;
    const id = `inf-${secNum.replace(/\./g, "-")}-${slugify(cleanTitle)}`;

    entries.push({
      id,
      source: "infracciones",
      category: "sanciones",
      sectionNumber: secNum,
      title,
      penalty: currentPenalty,
      content,
      keywords: buildKeywords(title, content, [
        "infracción",
        "sanción",
        currentPenalty ? currentPenalty.toLowerCase() : "penalización",
      ]),
      page: currentPage,
      ...(FREQUENT_INFRACTION_SECTIONS.has(secNum) ? { isFrequent: true } : {}),
    });
  };

  for (let p = 41; p <= 69; p++) {
    const page = pages[p - 1];
    if (!page) continue;
    const lines = cleanPageLines(page.text);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        currentLines.push("");
        continue;
      }

      // Ignorar encabezados de capítulo mayor: "2. ERRORES DE JUEGO", "3. ERRORES DE TORNEO", "4. CONDUCTA ANTIDEPORTIVA"
      if (/^[2-4]\.\s+(ERRORES DE JUEGO|ERRORES DE TORNEO|CONDUCTA ANTIDEPORTIVA)$/i.test(line)) {
        continue;
      }

      // Detectar subsección: "1.1. Definición de Penalizaciones", "2.1. Error de juego — Efectos olvidados Sin penalización", etc.
      const subMatch = line.match(/^([1-4]\.\d+)\.\s+(.+)$/);
      if (subMatch) {
        flush();
        currentNum = subMatch[1];
        currentPage = p;
        currentLines = [];
        currentPenalty = null;
        awaitingPenaltyLine = false;

        const rest = subMatch[2].trim();

        // Para secciones 2.x, 3.x, 4.x el título puede incluir la penalización en la misma línea o en la siguiente
        const major = Number(currentNum.split(".")[0]);
        if (major >= 2) {
          const inlinePenalty = rest.match(
            /^(.*?)\s+(Sin penalización|Advertencia\s*\(?Warning\)?|Advertencia|Pérdida de [Jj]uego\s*\(?Game [Ll]oss\)?|Pérdida de [Jj]uego|Descalificación y Expulsión [Pp]ermanente|Descalificación)$/i
          );
          if (inlinePenalty) {
            currentTitle = inlinePenalty[1].trim();
            currentPenalty = normalizePenalty(inlinePenalty[2]);
            // Verificar si la siguiente línea completa "(Warning)" o "(Game loss)"
            if (
              i + 1 < lines.length &&
              /^\((Warning|Game\s*[Ll]oss)\)$/i.test(lines[i + 1].trim())
            ) {
              i++;
            }
          } else {
            currentTitle = rest;
            awaitingPenaltyLine = true;
          }
        } else {
          currentTitle = rest;
        }
        continue;
      }

      if (awaitingPenaltyLine && currentNum) {
        const maybePenalty = normalizePenalty(line);
        if (
          maybePenalty &&
          /^(Sin penalización|Advertencia|Pérdida de [Jj]uego|Descalificación|\(Warning\)|\(Game [Ll]oss\))/i.test(
            line
          )
        ) {
          currentPenalty = maybePenalty;
          awaitingPenaltyLine = false;
          // Saltar línea suelta "(Warning)" / "(Game Loss)" si viene inmediatamente después
          if (
            i + 1 < lines.length &&
            /^\((Warning|Game\s*[Ll]oss)\)$/i.test(lines[i + 1].trim())
          ) {
            i++;
          }
          continue;
        }
        awaitingPenaltyLine = false;
      }

      if (currentNum) {
        currentLines.push(lines[i]);
      }
    }
  }
  flush();

  return entries;
}

function parseTorneoAndInfracciones(pages: PageText[]): RuleEntry[] {
  return [...parseTorneoPart1(pages), ...parseInfraccionesPart2(pages)];
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const manualPdf = await resolvePdfPath([
    "Manual-oficial-Lairen-TCG.pdf",
    "Manual oficial - Lairen TCG (1).pdf",
  ]);
  const torneoPdf = await resolvePdfPath([
    "Reglas-de-torneo.pdf",
    "Reglas de torneo (1).pdf",
  ]);

  console.log(`Extrayendo Manual: ${path.basename(manualPdf)}...`);
  const manualPages = await extractPages(manualPdf);
  const manualEntries = parseManual(manualPages);

  console.log(`Extrayendo Torneo e Infracciones: ${path.basename(torneoPdf)}...`);
  const torneoPages = await extractPages(torneoPdf);
  const torneoEntries = parseTorneoAndInfracciones(torneoPages);

  const manualOutPath = path.join(OUT_DIR, "manual-juego.json");
  const torneoOutPath = path.join(OUT_DIR, "reglas-torneo.json");

  await writeFile(
    manualOutPath,
    JSON.stringify(manualEntries, null, 2) + "\n",
    "utf8"
  );
  await writeFile(
    torneoOutPath,
    JSON.stringify(torneoEntries, null, 2) + "\n",
    "utf8"
  );

  const glossaryCount = manualEntries.filter((e) => e.category === "glosario").length;
  const pyramidCount = manualEntries.filter((e) => e.category === "piramide").length;
  const torneoCount = torneoEntries.filter((e) => e.source === "torneo").length;
  const infCount = torneoEntries.filter((e) => e.source === "infracciones").length;

  console.log("\nExtracción completada:");
  console.log(`- ${manualOutPath}: ${manualEntries.length} entradas (Glosario: ${glossaryCount}, Pirámide: ${pyramidCount})`);
  console.log(`- ${torneoOutPath}: ${torneoEntries.length} entradas (Torneo: ${torneoCount}, Infracciones: ${infCount})`);
}

main().catch((err) => {
  console.error("Error ejecutando parse-pdfs.ts:", err);
  process.exit(1);
});
