# AGENTS.md — Guía Maestra de Desarrollo para OpenCode

## 1. Rol y Contexto del Proyecto
Estás construyendo **Lairen Companion**, una Progressive Web App (PWA) mobile-first, 100% frontend, pública (sin autenticación/login) y con soporte offline diseñada para jugadores del juego de cartas coleccionables argentino **Lairen: La Historia**.

El objetivo principal es ofrecer dos herramientas críticas durante una partida en mesa:
1. **Contador de Vidas 1v1** (cara a cara, un solo dispositivo compartido por mesa).
2. **Consultor Instantáneo de Reglas y Torneos** (búsqueda fuzzy client-side sobre el Manual Oficial de Juego, Glosario, Reglas de Torneo y Guía de Infracciones).

---

## 2. Stack Tecnológico Obligatorio
- **Framework:** Next.js 15+ (App Router) con TypeScript estricto.
- **Estilos:** Tailwind CSS v4 (o v3.4+) con variables CSS para paleta temática oscura/dorada.
- **Íconos:**
  - `react-icons` (específicamente el set `react-icons/gi` - Game Icons para elementos de juego).
  - `@phosphor-icons/react` (usar `weight="duotone"` o `weight="fill"` para UI, navegación y controles).
  - **PROHIBIDO usar `lucide-react`.**
- **Búsqueda:** `fuse.js` (búsqueda tolerante a errores de tipeo y acentos en cliente).
- **Offline / PWA:** `manifest.json` completo + Service Worker (vía `@serwist/next` o `next-pwa` compatible con App Router) para funcionar sin conexión a internet en locales de juego.
- **Deploy Target:** Vercel (`next build` limpio, sin dependencias de servidor externo ni bases de datos).

---

## 3. Reglas de Arquitectura y Calidad de Código
1. **Frontend-Only & Zero-Auth:** No crear rutas de API innecesarias, ni conexiones a PostgreSQL/Prisma, ni pantallas de login. Toda la data de reglas reside en archivos JSON estáticos importados en build-time desde `src/data/`.
2. **Aislamiento por Dispositivo:** Toda preferencia del usuario (colores de jugadores, estado actual de vidas, tiempo de ronda) se persiste en `localStorage` para que cada jugador que abra el link público en Vercel tenga su sesión independiente.
3. **Mobile-First Real:**
   - La vista principal `/` (Contador de Vidas) debe ocupar exactamente `100dvh` sin scroll vertical.
   - Bloquear el zoom accidental por doble tap (`touch-action: manipulation`) en los botones `+` y `-` de vida.
   - Implementar la **Screen Wake Lock API** (`navigator.wakeLock`) mediante un hook `useWakeLock` para evitar que la pantalla del teléfono se apague durante la partida.
4. **Fidelidad al Reglamento de Lairen:**
   - Vida inicial por defecto: `20` para cada jugador.
   - Al llegar a `5` vidas o menos, activar visualmente el indicador de **Supervivencia** (mecánica oficial del juego).
   - Reloj de ronda estándar: `35:00` minutos con alerta visual al llegar a `00:00` recordando los **6 turnos adicionales / 10 minutos extras** de torneo.

---

## 4. Documentación de Referencia en el Repositorio
Antes de escribir código, leer en orden:
1. `PLAN.md` — Fases de implementación, estructura de carpetas y criterios de aceptación.
2. `DESIGN.md` — Paleta de colores, tipografía, mapeo exacto de íconos y layout visual.
3. `DATA_SCHEMA.md` — Esquema JSON de los reglamentos y reglas para el script de extracción de PDFs (`scripts/parse-pdfs.ts`).