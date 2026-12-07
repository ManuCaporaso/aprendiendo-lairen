import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  PenaltyLevel,
  RuleCategory,
  RuleEntry,
  RuleSource,
} from "../src/types/lairen";

const VALID_SOURCES: RuleSource[] = ["manual", "torneo", "infracciones"];
const VALID_CATEGORIES: RuleCategory[] = [
  "fundamentos",
  "fases-turno",
  "zonas-cartas",
  "pila-prioridad",
  "piramide",
  "glosario",
  "reglas-torneo",
  "sanciones",
];
const VALID_PENALTIES: PenaltyLevel[] = [
  "Sin penalización",
  "Warning",
  "Game Loss",
  "Descalificación",
  "Descalificación y Expulsión Permanente",
  null,
];

const errors: string[] = [];
const warnings: string[] = [];

function fail(message: string) {
  errors.push(message);
}

function warn(message: string) {
  warnings.push(message);
}

async function loadDataset(filename: string): Promise<RuleEntry[]> {
  const full = path.join(process.cwd(), "src", "data", filename);
  const raw = await readFile(full, "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`${filename} no contiene un array JSON`);
  }
  return parsed as RuleEntry[];
}

function validateCommon(entries: RuleEntry[], filename: string) {
  const ids = new Set<string>();

  for (const [index, entry] of entries.entries()) {
    const where = `${filename}[${index}] (${entry.id ?? "sin id"})`;

    if (typeof entry.id !== "string" || !/^[a-z0-9-]+$/.test(entry.id)) {
      fail(`${where}: id inválido "${entry.id}"`);
    }
    if (ids.has(entry.id)) {
      fail(`${where}: id duplicado "${entry.id}"`);
    }
    ids.add(entry.id);

    if (!VALID_SOURCES.includes(entry.source)) {
      fail(`${where}: source inválido "${entry.source}"`);
    }
    if (!VALID_CATEGORIES.includes(entry.category)) {
      fail(`${where}: category inválida "${entry.category}"`);
    }
    if (!VALID_PENALTIES.includes(entry.penalty ?? null)) {
      fail(`${where}: penalty inválido "${entry.penalty}"`);
    }
    if (entry.penalty !== undefined && entry.source !== "infracciones") {
      fail(`${where}: penalty definido en una entrada que no es de infracciones`);
    }
    if (typeof entry.title !== "string" || entry.title.trim().length < 2) {
      fail(`${where}: título vacío o demasiado corto`);
    }
    if (typeof entry.content !== "string" || entry.content.trim().length < 30) {
      fail(`${where}: contenido vacío o demasiado corto (${entry.content?.length ?? 0} chars)`);
    } else if (entry.content.trim().length < 80) {
      warn(`${where}: contenido breve (${entry.content.length} chars)`);
    }
    if (!Number.isInteger(entry.page) || entry.page < 1 || entry.page > 100) {
      fail(`${where}: page inválida ${entry.page}`);
    }
    if (!Array.isArray(entry.keywords) || entry.keywords.length === 0) {
      fail(`${where}: keywords vacío`);
    } else if (entry.keywords.length > 14) {
      fail(`${where}: demasiados keywords (${entry.keywords.length})`);
    } else if (entry.keywords.some((k) => typeof k !== "string" || !k.trim())) {
      fail(`${where}: keyword inválido`);
    }

    // Limpieza: ruido repetitivo del PDF
    const noisePatterns: Array<[RegExp, string]> = [
      [/\d+\s*\|\s*P[aá]gina/i, "número de página ('| Página')"],
      [/\[Page\s*\d+\]/i, "marcador [Page N]"],
      [/^P[aá]gina\s*\d+$/im, "pie 'Página N'"],
      [/Última actualización\s*:/i, "pie 'Última actualización'"],
      [/^\s*Índice\s*$/im, "encabezado 'Índice'"],
    ];
    for (const [re, label] of noisePatterns) {
      if (re.test(entry.content)) {
        fail(`${where}: contenido conserva ${label}`);
      }
    }

    // Chequeo de integridad básica de párrafos
    if (/\n{3,}/.test(entry.content)) {
      warn(`${where}: más de un párrafo vacío consecutivo`);
    }
    if (entry.content.includes("  ")) {
      warn(`${where}: espacios dobles en contenido`);
    }
  }
}

function expectEntry(
  entries: RuleEntry[],
  predicate: (e: RuleEntry) => boolean,
  description: string
): RuleEntry | undefined {
  const found = entries.find(predicate);
  if (!found) fail(`Falta entrada esperada: ${description}`);
  return found;
}

async function main() {
  const manual = await loadDataset("manual-juego.json");
  const torneo = await loadDataset("reglas-torneo.json");

  validateCommon(manual, "manual-juego.json");
  validateCommon(torneo, "reglas-torneo.json");

  // --- Validación específica del Manual ---
  const glossary = manual.filter((e) => e.category === "glosario");
  if (glossary.length < 70) {
    fail(`Glosario incompleto: ${glossary.length} entradas (se esperan 70+)`);
  } else {
    console.log(`✓ Glosario: ${glossary.length} términos independientes`);
  }

  for (const term of ["Supervivencia", "Sorpresivo", "Despertar", "La Pila", "Prioridad", "Averno", "Derrumbar"]) {
    expectEntry(
      manual,
      (e) => e.category === "glosario" && e.title.toLowerCase() === term.toLowerCase(),
      `término de glosario "${term}"`
    );
  }

  const pyramid = manual.filter((e) => e.category === "piramide");
  if (pyramid.length < 11) {
    fail(`Pirámide incompleta: ${pyramid.length} entradas (base + 10 escalones = 11)`);
  } else {
    console.log(`✓ Pirámide: ${pyramid.length} entradas (base + 10 escalones + sintesis)`);
  }
  for (let n = 1; n <= 10; n++) {
    expectEntry(
      manual,
      (e) => e.category === "piramide" && e.sectionNumber === String(n),
      `escalón ${n} de la Pirámide`
    );
  }

  const phases = manual.filter((e) => e.category === "fases-turno");
  if (phases.filter((e) => /^[1-8]\. Fase|^[1-8]\. Primera|^[1-8]\. Segunda/.test(e.title)).length < 8) {
    fail("No se detectaron las 8 fases del turno como entradas separadas");
  } else {
    console.log(`✓ Fases del turno: ${phases.length} entradas (8 fases + estructura)`);
  }

  const pila = expectEntry(
    manual,
    (e) => e.id === "pila-la-pila",
    "entrada 'La Pila'"
  );
  if (pila && !/resolv|pila|orden/i.test(pila.content)) {
    fail("'La Pila' no describe resolución");
  }

  const supervivencia = manual.find((e) => e.title.toLowerCase() === "supervivencia");
  if (supervivencia && !/5 vidas/i.test(`${supervivencia.title} ${supervivencia.content} ${supervivencia.keywords.join(" ")}`)) {
    warn("'Supervivencia' no menciona explícitamente '5 vidas'");
  }

  // --- Validación específica de Reglas de Torneo + Infracciones ---
  const torneoOnly = torneo.filter((e) => e.source === "torneo");
  const infracciones = torneo.filter((e) => e.source === "infracciones");

  if (torneoOnly.length < 40) {
    fail(`Reglas de torneo incompletas: ${torneoOnly.length} entradas`);
  } else {
    console.log(`✓ Reglas de torneo: ${torneoOnly.length} entradas`);
  }

  for (const num of ["6.1", "6.2", "6.3", "7.2"]) {
    expectEntry(torneoOnly, (e) => e.sectionNumber === num, `sección de torneo ${num}`);
  }

  const reino = expectEntry(torneoOnly, (e) => e.sectionNumber === "6.1", "6.1 Reino");
  if (reino && !/45|60|4 copias/i.test(reino.content)) {
    fail("6.1 no incluye restricciones de 45-60 cartas / 4 copias");
  }
  const boveda = expectEntry(torneoOnly, (e) => e.sectionNumber === "6.2", "6.2 Bóveda");
  if (boveda && !(/15 cartas/.test(boveda.content) && /30 puntos/.test(boveda.content))) {
    fail("6.2 no incluye 15 tesoros / máximo 30 puntos");
  }
  const sidedeck = expectEntry(torneoOnly, (e) => e.sectionNumber === "6.3", "6.3 Sidedeck");
  if (sidedeck && !/7 cartas/.test(sidedeck.content)) {
    fail("6.3 no incluye sidedeck de 7 cartas");
  }
  const rounds = expectEntry(torneoOnly, (e) => e.sectionNumber === "7.2", "7.2 Tabla de rondas");
  if (rounds && !/6[–-]8/.test(rounds.content) && !/513[–-]1024/.test(rounds.content)) {
    fail("7.2 no contiene la tabla de rondas suizas estructurada");
  }

  const sanctioned = ["2.1", "2.2", "2.3", "3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8"];
  for (const num of sanctioned) {
    const entry = expectEntry(
      infracciones,
      (e) => e.sectionNumber === num,
      `infracción ${num}`
    );
    if (entry && (entry.penalty === undefined || entry.penalty === null)) {
      fail(`Infracción ${num} no tiene nivel de sanción asignado`);
    }
  }
  const withPenalty = infracciones.filter((e) => e.penalty && e.penalty !== null);
  console.log(`✓ Guía de Infracciones: ${infracciones.length} entradas (${withPenalty.length} con sanción asignada)`);

  const juegoLento = expectEntry(
    infracciones,
    (e) => e.sectionNumber === "3.3",
    "infracción 3.3 Juego lento"
  );
  if (juegoLento && juegoLento.penalty !== "Warning") {
    fail(`3.3 Juego lento debería ser Warning, tiene ${juegoLento.penalty}`);
  }
  const expulsion = infracciones.filter(
    (e) => e.penalty === "Descalificación y Expulsión Permanente"
  );
  if (expulsion.length === 0) {
    fail("No se detectó ninguna sanción de 'Descalificación y Expulsión Permanente'");
  }

  // --- Salida ---
  console.log(`\nResumen: ${manual.length} entradas en manual-juego.json, ${torneo.length} en reglas-torneo.json`);
  if (warnings.length) {
    console.log(`\nAdvertencias (${warnings.length}):`);
    for (const w of warnings.slice(0, 30)) console.log(`  ⚠ ${w}`);
    if (warnings.length > 30) console.log(`  ... y ${warnings.length - 30} más`);
  }
  if (errors.length) {
    console.error(`\nErrores de validación (${errors.length}):`);
    for (const e of errors.slice(0, 60)) console.error(`  ✗ ${e}`);
    if (errors.length > 60) console.error(`  ... y ${errors.length - 60} más`);
    process.exit(1);
  }

  console.log("\n✓ Validación de datos completada sin errores.");
}

main().catch((err) => {
  console.error("Error validando datasets:", err);
  process.exit(1);
});
