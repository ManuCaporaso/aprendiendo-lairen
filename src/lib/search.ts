/**
 * Normalización compartida por los buscadores de reglas y cartas.
 * Quita acentos y mayúsculas para que Fuse.js compare como en /reglas.
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
