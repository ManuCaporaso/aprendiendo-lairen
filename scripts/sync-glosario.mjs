#!/usr/bin/env node
/**
 * Sincroniza el glosario local (src/data/manual-juego.json) con el glosario
 * publicado en https://lairentcg.com.ar/glosario.
 *
 * El sitio es una SPA (Angular) renderizada en cliente: la respuesta de
 * https://lairentcg.com.ar/glosario es HTML. El script detecta eso y usa el
 * endpoint JSON de la API del sitio (los endpoints se descubrieron en el
 * bundle de la SPA). Como último recurso, parsea el HTML buscando pares
 * "Nombre – Definición".
 *
 * El formato local se mantiene exactamente: el glosario vive en las
 * entradas del array de src/data/manual-juego.json con
 * category === "glosario" (keys: id, source, category, title, content,
 * keywords, page, isFrequent?).
 *
 * Seguridad: si la descarga falla o devuelve 0 términos, aborta sin
 * pisar el archivo local.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_GLOSSARY_PATH = path.resolve(SCRIPT_DIR, "..", "src", "data", "manual-juego.json");

const SOURCE_URL = "https://lairentcg.com.ar/glosario";
// Endpoints JSON de la API del sitio (base encontrada en el bundle de la SPA).
const API_FALLBACKS = [
  "https://lairentcg.com.ar:8443/api/glosario/keywords/todos",
  "https://lairentcg.com.ar/api/glosario/keywords/todos",
];

const FETCH_TIMEOUT_MS = 20000;

// ---------------------------------------------------------------------------
// Utilidades de normalización
// ---------------------------------------------------------------------------

/** Normaliza para comparar: minúsculas, sin acentos, solo [a-z0-9]. */
const normKey = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Tokens alfanuméricos de un texto (sin acentos, minúsculas). */
const tokensOf = (s) => {
  const n = String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return n.match(/[a-z0-9]+/g) || [];
};

/** Forma canónica (para comparar si dos definiciones son iguales). */
const canon = (s) => String(s).replace(/\s+/g, " ").trim();

/** Normaliza espacios/saltos de línea conservando los saltos dobles (\n\n). */
const normalizeDefinition = (def) =>
  String(def)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

// ---------------------------------------------------------------------------
// Extracción de pares "Nombre – Definición"
// ---------------------------------------------------------------------------

function isJsonText(text) {
  const t = text.trim();
  return t.startsWith("[") || t.startsWith("{");
}

function parsePairString(str) {
  const m = String(str).match(/^\s*(.+?)\s+[–—]\s+(.+?)\s*$/);
  if (!m) return null;
  return { name: m[1].trim(), definition: m[2].trim() };
}

/** Extrae pares de un HTML (parseo con regex, sin dependencias). */
function extractPairsFromHtml(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const items = [];
  const re = /([^\n<>]{2,120}?)\s+[–—]\s+([^\n<>]{5,})/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const pair = parsePairString(`${m[1]} ${m[2]}`);
    if (pair && pair.name && pair.definition) items.push(pair);
  }
  return items;
}

/** Extrae los items (name + definition) desde un payload JSON. */
function extractItemsFromJson(payload) {
  let arr = null;
  if (Array.isArray(payload)) arr = payload;
  else if (payload && typeof payload === "object") {
    if (Array.isArray(payload.items)) arr = payload.items;
    else if (Array.isArray(payload.keywords)) arr = payload.keywords;
  }
  if (!arr) throw new Error("El payload JSON no contiene un array de términos");

  const items = [];
  for (const raw of arr) {
    if (typeof raw === "string") {
      const pair = parsePairString(raw);
      if (pair) items.push(pair);
      continue;
    }
    if (!raw || typeof raw !== "object") continue;
    const name = raw.keywordNombre ?? raw.nombre ?? raw.title ?? raw.name;
    const def = raw.keywordDefinicion ?? raw.definicion ?? raw.definition ?? raw.content;
    if (typeof name === "string" && name.trim()) {
      items.push({ name: name.trim(), definition: typeof def === "string" ? def : String(def ?? "") });
    }
  }
  return items;
}

// ---------------------------------------------------------------------------
// Descarga
// ---------------------------------------------------------------------------

async function fetchText(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status} para ${url}`);
  return res.text();
}

async function fetchGlossaryItems() {
  // 1) Intenta la URL solicitada.
  let text = null;
  try {
    text = await fetchText(SOURCE_URL);
  } catch {
    // Se prueba el endpoint JSON de la API.
  }

  if (text !== null && isJsonText(text)) {
    return extractItemsFromJson(JSON.parse(text));
  }

  // 2) El contenido viene renderizado en cliente: usar el endpoint JSON de la API.
  console.log(
    "Nota: https://lairentcg.com.ar/glosario responde HTML (renderizado en cliente); usando el endpoint JSON de la API del sitio."
  );
  for (const url of API_FALLBACKS) {
    try {
      const apiText = await fetchText(url);
      if (isJsonText(apiText)) return extractItemsFromJson(JSON.parse(apiText));
    } catch {
      // Se prueban los siguientes endpoints.
    }
  }

  // 3) Último recurso: parsear el HTML buscando pares "Nombre – Definición".
  if (text !== null) {
    console.warn("Advertencia: no se encontró el endpoint JSON; parseando el HTML directamente.");
    return extractPairsFromHtml(text);
  }

  throw new Error(`No se pudo descargar ${SOURCE_URL}`);
}

// ---------------------------------------------------------------------------
// Matching contra las entradas locales
// ---------------------------------------------------------------------------

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[n];
}

/** Extrae el id slug a partir del nombre (mismo criterio que el archivo local). */
const slugify = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Quita el prefijo "Nombre:" o '"Nombre":' de la definición. */
function stripDefinitionLabel(def, name) {
  const s = String(def).trim();
  // Prefijos tipo "Nombre: X" entre comillas (ej. "Resurrección: X". Condena...).
  const quoted = s.match(/^\s*"([^"]*)"\s*\.?\s*/);
  if (quoted && quoted[1].includes(":")) {
    return s.slice((quoted.index ?? 0) + quoted[0].length);
  }
  const m = s.match(/^\s*(?:"([^"]*)"|([^:]*?))\s*:\s*/);
  if (!m) return s;
  const label = m[1] !== undefined ? m[1] : m[2];
  const nameTokens = tokensOf(name);
  const labelTokens = tokensOf(label);
  // Solo se quita el prefijo si el label y el nombre son compatibles:
  // todos los tokens del label están en el nombre, o viceversa.
  if (
    (nameTokens.length > 0 && labelTokens.every((t) => nameTokens.includes(t))) ||
    (labelTokens.length > 0 && nameTokens.every((t) => labelTokens.includes(t)))
  ) {
    return s.slice((m.index ?? 0) + m[0].length);
  }
  return s;
}

function findEntry(name, entries) {
  const nk = normKey(name);

  // 1) Coincidencia exacta por título o por id (slug).
  let e = entries.find(
    (en) => normKey(en.title) === nk || normKey(en.id.replace(/^glosario-/, "")) === nk
  );
  if (e) return e;

  // 2) Todos los tokens del nombre aparecen en el título de la entrada.
  const toks = tokensOf(name);
  if (toks.length > 0) {
    e = entries.find((en) => toks.every((t) => tokensOf(en.title).includes(t)));
    if (e) return e;
  }

  // 3) Fuzzy: distancia de edición <= 1 con la misma longitud
  //    (correcciones tipográficas; evita fusionar "Fulgor X" con "Fulgor").
  for (const en of entries) {
    const cands = [normKey(en.title), normKey(en.id.replace(/^glosario-/, ""))];
    for (const c of cands) {
      if (c && c.length === nk.length && levenshtein(c, nk) <= 1) return en;
    }
  }
  return null;
}

function buildKeywords(name) {
  const base = ["glosario", "definición", "palabra clave"];
  const seen = new Set(base);
  for (const t of tokensOf(name)) {
    if (!seen.has(t)) {
      seen.add(t);
      base.push(t);
    }
  }
  return base;
}

function pickPageFor(name, entries) {
  const toks = tokensOf(name);
  let best = null;
  let bestScore = -1;
  for (const en of entries) {
    const et = tokensOf(en.title);
    const score = toks.filter((t) => et.includes(t)).length;
    if (score > bestScore) {
      bestScore = score;
      best = en;
    }
  }
  return best ? best.page : 1;
}

// ---------------------------------------------------------------------------
// Sincronización
// ---------------------------------------------------------------------------

async function main() {
  // 1) Descargar y extraer los términos.
  let items;
  try {
    items = await fetchGlossaryItems();
  } catch (err) {
    console.error(`Error al descargar el glosario: ${err.message}`);
    process.exit(1);
  }

  // 2) Normalizar, filtrar y ordenar alfabéticamente.
  const terms = items
    .map((it) => ({ name: it.name.trim(), definition: normalizeDefinition(it.definition) }))
    .filter((t) => t.name.length > 0 && t.definition.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  if (terms.length === 0) {
    console.error("El glosario descargado no contiene términos; abortando sin modificar el archivo.");
    process.exit(1);
  }

  // 3) Cargar el archivo local.
  let data;
  try {
    data = JSON.parse(await readFile(LOCAL_GLOSSARY_PATH, "utf8"));
  } catch (err) {
    console.error(`No se pudo leer ${LOCAL_GLOSSARY_PATH}: ${err.message}`);
    process.exit(1);
  }
  if (!Array.isArray(data)) {
    console.error(`${LOCAL_GLOSSARY_PATH} no contiene un array JSON`);
    process.exit(1);
  }

  const entries = data.filter((e) => e && e.category === "glosario");
  const usedIds = new Set(entries.map((e) => e.id));

  const counts = { agregados: 0, modificados: 0, "sin cambios": 0 };

  for (const term of terms) {
    const entry = findEntry(term.name, entries);
    if (entry) {
      const newContent = stripDefinitionLabel(term.definition, term.name);
      if (canon(newContent) !== canon(entry.content)) {
        entry.content = newContent;
        counts.modificados++;
      } else {
        counts["sin cambios"]++;
      }
    } else {
      // Término nuevo: crear la entrada manteniendo la estructura local.
      const id = `glosario-${slugify(term.name)}`;
      if (usedIds.has(id)) {
        console.warn(`Advertencia: id duplicado omitido para "${term.name}" (${id})`);
        continue;
      }
      usedIds.add(id);
      const newEntry = {
        id,
        source: "manual",
        category: "glosario",
        title: term.name,
        content: stripDefinitionLabel(term.definition, term.name),
        keywords: buildKeywords(term.name),
        page: pickPageFor(term.name, entries),
      };
      entries.push(newEntry);
      data.push(newEntry);
      counts.agregados++;
    }
  }

  // 4) Guardar el archivo (sobrescribe solo si la descarga fue exitosa).
  const output = JSON.stringify(data, null, 2) + "\n";
  await writeFile(LOCAL_GLOSSARY_PATH, output, "utf8");

  console.log(
    `Glosario sincronizado: ${counts.agregados} agregados, ${counts.modificados} modificados, ${counts["sin cambios"]} sin cambios, ${terms.length} total`
  );
  console.log(`Términos extraídos: ${terms.length}`);
  console.log("Ejemplos:");
  for (const t of terms.slice(0, 2)) {
    const content = stripDefinitionLabel(t.definition, t.name);
    console.log(` - ${t.name}: ${content.slice(0, 80)}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack : err);
  process.exit(1);
});
