# DATA_SCHEMA.md — Estructura de Datos y Extracción de PDFs

## 1. Interfaces TypeScript (`src/types/lairen.ts`)

```typescript
export type RuleSource = 'manual' | 'torneo' | 'infracciones';

export type RuleCategory =
  | 'fundamentos'
  | 'fases-turno'
  | 'zonas-cartas'
  | 'pila-prioridad'
  | 'piramide'
  | 'glosario'
  | 'reglas-torneo'
  | 'sanciones';

export type PenaltyLevel =
  | 'Sin penalización'
  | 'Warning'
  | 'Game Loss'
  | 'Descalificación'
  | 'Descalificación y Expulsión Permanente'
  | null;

export interface RuleEntry {
  id: string;               // Slug único, ej: "glosario-resguardo" o "inf-3-3-juego-lento"
  source: RuleSource;       // Documento origen
  category: RuleCategory;   // Categoría para chips de filtrado
  sectionNumber?: string;   // Ej: "2.3", "4.1", "3.3"
  title: string;            // Título de la regla o palabra clave del glosario
  penalty?: PenaltyLevel;   // Solo aplica a entries de 'infracciones'
  content: string;          // Texto completo limpio y bien formateado con saltos de párrafo
  keywords: string[];       // Sinónimos y términos relacionados para potenciar búsqueda
  page: number;             // Página aproximada del PDF original
  isFrequent?: boolean;     // True para reglas más consultadas en mesa
}

export interface LifeChangeLog {
  id: string;
  timestamp: number;
  player: 'player1' | 'player2';
  delta: number;            // Ej: -3, +2
  newTotal: number;
}
```

---

## 2. Reglas para el Script de Extracción (`scripts/parse-pdfs.ts`)

El script debe leer ambos PDFs de `/pdfs` y generar dos archivos JSON limpios y determinísticos:
1. `src/data/manual-juego.json` (proveniente de `Manual oficial - Lairen TCG (1).pdf`)
2. `src/data/reglas-torneo.json` (proveniente de `Reglas de torneo (1).pdf`)

### Instrucciones de Limpieza y Parseo:
1. **Limpieza de ruido:** Eliminar líneas que contengan únicamente números de página (`"12 | Página"`, `"Página 3"`, `"[Page 14]"`), nombres de artistas sueltos en ejemplos visuales de cartas o pies de página repetitivos.
2. **Segmentación del Manual Oficial (`manual-juego.json`):**
   - **Secciones Principales (Págs. 4–47):** Dividir por títulos de sección (`Preparación de Juego`, `¿Qué es un Mulligan?`, `Estructura de un turno` + cada una de las 8 fases como sub-entradas individuales, `Zonas de juego`, `Tipo de cartas`, `La Pila`, `¿Qué implica tener prioridad de juego?`, `Eventos basados en estado`, `Habilidades`, `Daño, -X/-X y contadores`, `Acumulación de habilidades`, `Pirámide de Interacciones de Juego` + cada uno de los 10 escalones).
   - **Glosario Alfabético (Págs. 48–76):** Detectar cada término en negrita seguido de dos puntos (`Agotar:`, `Agrupar:`, `Aparición en juego:`, `Aplastar X:`, `Apoyo:`, `Arrollar:`, ..., `Vigía:`) y crear **un objeto `RuleEntry` independiente por cada término** con `category: 'glosario'`.
3. **Segmentación de Reglas de Torneo (`reglas-torneo.json`):**
   - **Parte 1: Reglas de Torneo (Págs. 4–37):** Dividir por numeración (`1.1` a `7.3`), asignando `source: 'torneo'` y `category: 'reglas-torneo'`. Incluir explícitamente las restricciones de armado de mazo (`6.1` Reino, `6.2` Bóveda, `6.3` Sidedeck) y la tabla de rondas (`7.2`).
   - **Parte 2: Guía de Procedimientos de Infracciones (Págs. 39–69):** Dividir por sección (`1.1` a `4.8`), asignando `source: 'infracciones'`, `category: 'sanciones'` y extrayendo automáticamente el campo `penalty` (`Sin penalización`, `Warning`, `Game Loss`, `Descalificación`).
4. **Enriquecimiento de `keywords`:**
   - Agregar sinónimos comunes de jugadores de TCG (ej. en `Derrumbar` agregar `"milleo"`, `"mill"`; en `Sorpresivo` agregar `"flash"`, `"instantáneo"`; en `Interrumpir` agregar `"counter"`, `"anular"`; en `Averno` agregar `"exilio"`, `"remover"`).
5. **Fallback / Curación Manual Garantizada:**
   - Si alguna sección del PDF tiene formato tabular o gráfico complejo (como la Pirámide de Interacciones o la Tabla de Rondas Suizas), asegurar que su contenido en el JSON quede redactado en texto claro y estructurado para que la búsqueda nunca devuelva texto cortado o ilegible.