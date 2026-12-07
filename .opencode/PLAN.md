# PLAN.md — Plan de Ejecución y Arquitectura

## 1. Estructura de Carpetas del Proyecto
```text
├── docs/                      # Archivos .md de especificación
├── pdfs/                      # PDFs fuente: "Manual oficial - Lairen TCG (1).pdf" y "Reglas de torneo (1).pdf"
├── public/
│   ├── manifest.json          # Manifiesto PWA (standalone, portrait, theme_color #0D0F14)
│   └── icons/                 # Íconos PWA (192x192, 512x512, apple-touch-icon)
├── scripts/
│   └── parse-pdfs.ts          # Script Node (pdf-parse) para generar los JSON estructurados
├── src/
│   ├── app/
│   │   ├── layout.tsx         # RootLayout con fuentes, metadata OpenGraph, WakeLock y BottomNav
│   │   ├── page.tsx           # Ruta "/": Contador de Vidas 1v1 (Pantalla principal)
│   │   ├── reglas/
│   │   │   └── page.tsx       # Ruta "/reglas": Buscador instantáneo unificado
│   │   └── herramientas/
│   │       └── page.tsx       # Ruta "/herramientas": Pirámide, Fases de Turno, Tablas y Compartir
│   ├── components/
│   │   ├── layout/
│   │   │   └── BottomNav.tsx  # Barra de navegación inferior fija (Vidas, Reglas, Referencia)
│   │   ├── life-counter/
│   │   │   ├── PlayerPanel.tsx     # Panel de jugador (soporta prop `rotated?: boolean`)
│   │   │   ├── CenterControls.tsx  # Barra central: Reloj de ronda, Reset, Dado/Moneda, Historial
│   │   │   ├── ColorPicker.tsx     # Modal/Popover de selección de color de fondo
│   │   │   ├── RoundTimerModal.tsx # Control de cronómetro de 35 min + 10 min turnos extras
│   │   │   └── DiceModal.tsx       # Lanzador animado de Dado D6 y Moneda
│   │   ├── rules/
│   │   │   ├── SearchHeader.tsx    # Input de búsqueda sticky + chips de filtro
│   │   │   └── RuleCard.tsx        # Tarjeta expandible con badge de fuente/sanción y texto
│   │   └── tools/
│   │       ├── InteractionPyramid.tsx # Esquema visual interactivo de los 10 escalones
│   │       ├── TurnPhases.tsx         # Guía rápida de las 8 fases y prioridad
│   │       └── TournamentTables.tsx   # Tabla de rondas suizas y reglas de construcción Dominación
│   ├── data/
│   │   ├── manual-juego.json  # Datos generados del Manual Oficial + Glosario
│   │   └── reglas-torneo.json # Datos generados de Reglas de Torneo + Infracciones
│   ├── hooks/
│   │   ├── useLocalStorage.ts # Persistencia segura en cliente (SSR-safe)
│   │   └── useWakeLock.ts     # Mantiene la pantalla encendida en partida
│   └── types/
│       └── lairen.ts          # Interfaces TypeScript (RuleEntry, GameState, PlayerConfig)
```

---

## 2. Fases de Implementación

### Fase 1: Inicialización y Configuración Base
- Inicializar proyecto Next.js con TypeScript y Tailwind CSS.
- Instalar dependencias: `react-icons`, `@phosphor-icons/react`, `fuse.js`, `pdf-parse` (como devDependency), `@types/pdf-parse`, `tsx`.
- Configurar `src/app/layout.tsx` con:
  - Fuentes de Google (`Cinzel` para números/títulos épicos y `Plus Jakarta Sans` para lectura rápida).
  - Metadata SEO y OpenGraph lista para compartir en WhatsApp/Discord.
  - Viewport configurado para evitar zoom accidental en móviles.

### Fase 2: Pipeline de Extracción de Reglas (`scripts/parse-pdfs.ts`)
- Crear script ejecutable con `npx tsx scripts/parse-pdfs.ts` que procese los dos PDFs ubicados en `/pdfs`.
- Limpiar encabezados/pies de página repetitivos (ej. `"4 | Página"`, `"Última actualización..."`).
- Estructurar en objetos `RuleEntry` siguiendo exactamente `DATA_SCHEMA.md`.
- **Validación crítica:** Verificar que las 70+ entradas del **Glosario** (págs. 48-76 del Manual) queden separadas individualmente por término clave, y que cada infracción de la **Guía de Procedimientos de Infracciones** tenga su nivel de sanción asignado.

### Fase 3: Módulo Contador de Vidas (`/`)
- Construir interfaz dividida verticalmente en `calc(100dvh - 64px)` (descontando la `BottomNav`):
  - **Panel Superior (Rival):** `rotate-180`, vida inicial `20`, fondo Azul Zafiro por defecto.
  - **Barra Central (48px - 56px de alto):** Botón Reloj de Ronda (`35:00`), Botón Reset (con confirmación de 1 toque), Botón Dado/Moneda, Botón Historial rápido de cambios de vida.
  - **Panel Inferior (Jugador):** Orientación normal `0deg`, vida inicial `20`, fondo Púrpura Arcano por defecto.
- **Interacción táctil en `PlayerPanel`:**
  - Tocar la mitad izquierda del panel resta `1` vida; mantener presionado (`> 400ms`) resta de a `5`.
  - Tocar la mitad derecha suma `1` vida; mantener presionado (`> 400ms`) suma de a `5`.
  - Mostrar feedback visual instantáneo del delta acumulado (ej. `-4` o `+2` flotando junto al número grande durante 1.5 segundos).
  - Mostrar badge dorado/rojo pulsante **"SUPERVIVENCIA"** automáticamente cuando `life <= 5`.

### Fase 4: Módulo Buscador de Reglas (`/reglas`)
- Implementar búsqueda instantánea con `Fuse.js` buscando sobre `title` (peso 0.5), `keywords` (peso 0.3) y `content` (peso 0.2).
- Filtros por chips horizontales con scroll:
  - `Todos`
  - `Glosario`
  - `Fases y Pila`
  - `Pirámide`
  - `Torneos`
  - `Sanciones`
- Al abrir la vista sin texto buscado, mostrar **"Consultas Frecuentes en Mesa"** (ej. *La Pila, Prioridad, Pirámide de Interacciones, Mulligan, Sorpresivo, Supervivencia, Despertar, Juego Lento*).

### Fase 5: Módulo Referencia Rápida (`/herramientas`)
- **Esquema Visual de la Pirámide de Interacciones:** Los 10 escalones (Base + Escalones 1 al 10) diferenciados por color (Área Roja: Propiedades 1-5; Área Azul: Atributos 6-10) con ejemplos resumidos al tocar cada escalón.
- **Resumen de las 8 Fases del Turno:** Checklist rápido con las ventanas de prioridad y recordatorios (ej. *Fase de Recargo: saltear Revelación con 7+ tesoros no ficha*).
- **Guía de Torneo y Armado de Mazos (Formato Dominación):**
  - Reino: 45-60 cartas (máx. 4 copias, máx. 2 subtipos).
  - Bóveda: 15 tesoros exactos (máx. 30 puntos totales, máx. 1 copia excepto genéricos).
  - Sidedeck: 7 cartas exactas (sin tesoros).
  - Tabla de rondas suizas según cantidad de jugadores (6-8 hasta 513-1024).
- **Botón "Compartir App / Instalar":** Copia URL al portapapeles con toast de confirmación y muestra guía de instalación PWA.

### Fase 6: PWA, Offline y Preparación para Vercel
- Configurar `public/manifest.json` y Service Worker para cachear rutas y JSONs.
- Ejecutar `npm run build` y verificar que no existan errores de TypeScript, hidratación ni rutas dinámicas rotas.