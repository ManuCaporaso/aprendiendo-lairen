# MEMORY.md — Estado y Decisiones del Proyecto (Lairen Companion)

## 1. Decisiones de Arquitectura (Inmutables)
- **Tipo de app:** PWA Frontend-only (Next.js App Router + TypeScript + Tailwind CSS).
- **Sin Backend / Sin DB:** No usar NestJS, PostgreSQL, Prisma ni autenticación. Todo corre client-side y persiste preferencias en `localStorage`.
- **Target de Deploy:** Vercel (`next build` estándar).
- **Íconos:** Prohibido usar `lucide-react`. Usar exclusivamente `react-icons/gi` (Game Icons) y `@phosphor-icons/react` (`duotone` / `fill`).
- **Estética:** Grimorio oscuro (`#0D0F14`) con acentos en dorado antiguo (`#D4AF37`), inspirado en los marcos de las cartas de *Lairen: La Historia*.

## 2. Fuentes de Datos
- `pdfs/Manual-oficial-Lairen-TCG.pdf` (76 págs. — Reglas de juego, Pirámide de 10 escalones, Glosario alfabético).
- `pdfs/Reglas-de-torneo.pdf` (69 págs. — Reglas de torneo Dominación, tiempo de ronda 35 min + 6 turnos extras, Guía de Infracciones).
- **Output esperado:** `src/data/manual-juego.json` y `src/data/reglas-torneo.json` generados por `scripts/parse-pdfs.ts`.

## 3. Estado Actual de Tareas (Checklist de Progreso)
- [x] Definición de arquitectura, diseño y esquema de datos (`AGENTS.md`, `.opencode/PLAN.md`, `.opencode/DESIGN.md`, `.opencode/DATA_SCHEMA.md`).
- [x] PDFs base ubicados y renombrados en `/pdfs`.
- [x] **Paso 1:** Inicializar proyecto Next.js + Tailwind + `fuse.js` + `react-icons` + `@phosphor-icons/react`.
- [x] **Paso 2:** Crear y ejecutar `scripts/parse-pdfs.ts` para generar los JSON en `src/data/` (validados con `scripts/validate-data.ts`).
- [x] **Paso 3:** Implementar Contador de Vidas (`/`) con pantalla dividida (arriba rotada `180deg`), reloj de ronda, dado D6/moneda y alerta de *Supervivencia* (`<= 5` vidas).
- [x] **Paso 4:** Implementar Buscador de Reglas (`/reglas`) con Fuse.js (búsqueda sin acentos, chips de filtro y consultas frecuentes).
- [x] **Paso 5:** Implementar Referencia Rápida (`/herramientas`) con Pirámide interactiva, checklist de 8 fases y tablas de Dominación.
- [x] **Paso 6:** Configurar PWA (`manifest.json` + Service Worker offline vía `@serwist/next`) y verificar build para Vercel.

## 4. Registro de Cambios y Notas Técnicas
- *2026-12-07:* Estructura inicial creada. Se descartó arquitectura fullstack (NestJS/PostgreSQL) en favor de PWA estática en Vercel para evitar cold-starts en mesa y garantizar uso offline público sin login.
- *2026-12-07 (Paso 1):* Proyecto inicializado con Next.js `15.5.29` (App Router, `src/`, TypeScript estricto), React `19.1.0` y Tailwind CSS `4.3.3` (fijado en `4.3.3` porque `4.3.4+` introduce `magic-string@1.x` ESM-only que rompe el require hook de Next 15 webpack). Instalados `fuse.js`, `react-icons`, `@phosphor-icons/react`, `tsx` y `pdf-parse` (v2 trae tipos propios; no se instaló `@types/pdf-parse`). Fuentes `Cinzel`, `Plus Jakarta Sans` y `Space Grotesk` configuradas en `layout.tsx`; paleta grimorio y utilidades base en `globals.css`; `outputFileTracingRoot` configurado en `next.config.ts`; `tsc --noEmit` y `next build` limpios.
- *2026-12-07 (Desvío de íconos):* `GiPyramid` y `GiSandClock` no existen en `react-icons` 5.7. Se usan equivalentes del mismo set: `GiGreatPyramid` (Referencia) y `GiSandsOfTime` (Reloj de ronda). Se mantiene la prohibición de `lucide-react`.
- *2026-12-07 (Paso 2):* Creados `scripts/parse-pdfs.ts` (extrae con `pdf-parse` v2, limpia ruido, segmenta por anclas y enriquece keywords) y `scripts/validate-data.ts` (chequea enums, IDs únicos, longitudes, ruido, glosario ≥ 70, 10 escalones de Pirámide, 8 fases, 6.1/6.2/6.3/7.2 y sanciones). Output: `src/data/manual-juego.json` (174 entradas: 129 glosario, 12 pirámide, 9 fases) y `src/data/reglas-torneo.json` (72 entradas: 48 torneo + 24 infracciones, 19 con sanción). 29 entradas marcadas `isFrequent`. Se aplicó curación manual a `Supervivencia` y `Fase 6`, y se corrigió el typo del PDF (`4.4 Soborno` → `4.5`) y la numeración partida de `4.8`. `npm run data:pipeline`, `typecheck`, `lint` y `build` limpios. Quedan 4 advertencias no bloqueantes por definiciones de glosario legítimamente breves.
- *2026-12-07 (Pasos 3–6):* Contador `/` con panel rival rotado, tap ±1 / long-press ±5 con feedback flotante, badge de Supervivencia ≤ 5, reloj persistente 35:00 con aviso de 6 turnos/10 min, dado D6/moneda, historial, selector de colores, `useWakeLock` y `useLocalStorage`. La `BottomNav` es fija de `64px + safe-area`; el contenido de `/` usa `h-dvh` con `pb-[calc(64px+var(--safe-bottom))]` para que nunca tape el panel inferior. `/reglas` usa Fuse.js con campos normalizados sin acentos (pesos 0.5/0.3/0.2), 7 chips y consultas frecuentes. `/herramientas` muestra Pirámide (roja 1–5 / azul 6–10), checklist de 8 fases y tablas de Dominación con botón compartir. PWA: `public/manifest.json`, iconos PNG generados por `scripts/generate-icons.py`, `/offline` y Service Worker `@serwist/next` (`src/sw.ts` → `public/sw.js`, excluido de ESLint y de Git). `npm run dev` y `npm start` verificados: 200 en `/`, `/reglas`, `/herramientas`, `/offline`, `/manifest.json` y `/sw.js`.
- *2026-12-07 (Gates finales):* `npm run typecheck`, `npm run lint`, `npm run build` (8/8 páginas estáticas) y `npm run validate:data` ejecutados en orden, todos limpios. Nota: `@serwist/next@9.6.0` emite un ExperimentalWarning de Node al cargar ESM desde CJS; no afecta el build ni el deploy en Vercel. `dev` usa `next dev` (sin Turbopack) para evitar el conflicto webpack/turbopack de Serwist.