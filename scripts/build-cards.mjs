import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readSheet } from "read-excel-file/node";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INPUT_FILE = path.join(ROOT_DIR, "data-source", "ListadoDeCartas.xlsx");
const OUTPUT_FILE = path.join(ROOT_DIR, "src", "data", "cartas.json");
const SHEET_NAME = "Datos";

const COLUMNS = [
  "Nombre",
  "Coste",
  "Texto",
  "Expansión",
  "Rareza",
  "Tipo",
  "Supertipo",
  "Subtipo 1",
  "Subtipo 2",
  "Aclaraciones",
  "Fuerza",
  "Resistencia",
];

/** Celdas vacías, NaN y centinelas de Excel se tratan como null. */
function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === "number") return !Number.isFinite(value);
  if (typeof value !== "string") return false;
  return (
    value.trim() === "" ||
    /^(nan|#n\/a|#value!|#null!|#div\/0!|#ref!)$/i.test(value.trim())
  );
}

/** Conserva los saltos de línea con sentido y elimina espacios/líneas sueltas. */
function cleanText(value) {
  if (isEmpty(value)) return null;
  const text = String(value)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[^\S\n]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .trim();
  return text || null;
}

function asInteger(value) {
  if (isEmpty(value)) return null;
  const number = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isInteger(number) ? number : null;
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

async function main() {
  const rows = await readSheet(INPUT_FILE, SHEET_NAME);

  if (rows.length === 0) {
    throw new Error(`La hoja "${SHEET_NAME}" está vacía`);
  }

  const header = rows[0].map((cell) => cleanText(cell)?.trim() ?? "");
  if (JSON.stringify(header) !== JSON.stringify(COLUMNS)) {
    throw new Error(
      `Estructura de columnas inesperada.\nEsperado: ${COLUMNS.join(" | ")}\nEncontrado: ${header.join(" | ")}`
    );
  }

  const column = Object.fromEntries(COLUMNS.map((name, index) => [name, index]));
  const ids = new Map();
  const cards = [];

  for (const [index, row] of rows.slice(1).entries()) {
    if (!row || row.every(isEmpty)) continue;

    const get = (name) => row[column[name]];
    const nombre = cleanText(get("Nombre"));
    if (!nombre) {
      throw new Error(`Fila ${index + 2} sin Nombre: no se puede generar el id`);
    }

    const baseId = slugify(nombre) || `carta-${index + 2}`;
    const seen = ids.get(baseId) ?? 0;
    ids.set(baseId, seen + 1);
    const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;

    const tipo = cleanText(get("Tipo"))?.toUpperCase() ?? null;
    const subtipos = [get("Subtipo 1"), get("Subtipo 2")]
      .map(cleanText)
      .filter((value) => value !== null);
    // Regla del reglamento: solo las UNIDADES exponen Fuerza / Resistencia.
    const isUnit = tipo === "UNIDAD";

    cards.push({
      id,
      nombre,
      coste: asInteger(get("Coste")),
      texto: cleanText(get("Texto")),
      expansion: cleanText(get("Expansión"))?.toUpperCase() ?? null,
      rareza: cleanText(get("Rareza"))?.toUpperCase() ?? null,
      tipo,
      supertipo: cleanText(get("Supertipo"))?.toUpperCase() ?? null,
      subtipos: [...new Set(subtipos)],
      aclaraciones: cleanText(get("Aclaraciones")),
      fuerza: isUnit ? asInteger(get("Fuerza")) : null,
      resistencia: isUnit ? asInteger(get("Resistencia")) : null,
    });
  }

  await mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
  await writeFile(OUTPUT_FILE, `${JSON.stringify(cards, null, 2)}\n`, "utf8");

  const units = cards.filter((card) => card.tipo === "UNIDAD").length;
  const rulings = cards.filter((card) => card.aclaraciones !== null).length;
  console.log(
    `✔ ${cards.length} cartas → ${path.relative(ROOT_DIR, OUTPUT_FILE)} ` +
      `(${units} unidades, ${rulings} con aclaración oficial)`
  );
}

main().catch((error) => {
  console.error("✖ Error en el pipeline de cartas:", error);
  process.exitCode = 1;
});
