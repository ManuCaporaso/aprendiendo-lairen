# DESIGN.md — Sistema Visual y Mapeo de Íconos

## 1. Identidad Estética ("Grimorio de Lairen")
La interfaz debe evocar el diseño gráfico de las cartas de **Lairen: La Historia** (fondos oscuros profundos, filetes geométricos dorados y alto contraste para legibilidad bajo luces de locales de juego).

### Paleta de Colores Base (UI General)
- **Fondo Principal:** `#0B0D12` (Obsidiana)
- **Fondo de Tarjetas / Superficies:** `#141821`
- **Fondo Elevado / Modales:** `#1C212E`
- **Borde Dorado Sutil:** `rgba(212, 175, 55, 0.28)`
- **Borde Dorado Activo:** `#D4AF37`
- **Acento Principal:** `#E5B84B` (Oro Lairen)
- **Texto Primario:** `#F4F4F6`
- **Texto Secundario:** `#9CA3AF`

### Paleta de Colores Personalizables para Jugadores (Contador de Vidas)
Cada jugador puede elegir su tema mediante el botón de paleta en su esquina:
1. **Azul Zafiro (Default Rival):** Gradiente de `#1B365D` a `#2B547E`
2. **Púrpura Arcano (Default Jugador):** Gradiente de `#3B2667` a `#5B3A9E`
3. **Carmesí Sangre:** Gradiente de `#5C1922` a `#8B2635`
4. **Verde Bosque:** Gradiente de `#1A4331` a `#276348`
5. **Dorado Realeza:** Gradiente de `#6B4F1D` a `#9A7328`
6. **Negro Averno:** Gradiente de `#14161D` a `#242834`

### Badges de Penalización (Guía de Infracciones)
- `Sin penalización`: Fondo `#1E293B`, texto `#94A3B8`, borde `#334155`
- `Warning` (Advertencia): Fondo `#451A03`, texto `#FBBF24`, borde `#D97706`
- `Game Loss` (Pérdida de Juego): Fondo `#450A0A`, texto `#F87171`, borde `#DC2626`
- `Descalificación`: Fondo `#3B0764`, texto `#E879F9`, borde `#9333EA`

---

## 2. Tipografía
- **Números del Contador de Vidas:** `Oswald` o `Space Grotesk` (weight `700`), tamaño `clamp(5.5rem, 22vw, 8.5rem)`, con `font-variant-numeric: tabular-nums` y sombra sutil `0 4px 20px rgba(0,0,0,0.45)`.
- **Títulos de Sección y Encabezados:** `Cinzel` (weight `700`) para títulos principales con tracking ligero (`0.03em`).
- **Cuerpo de Reglas y UI:** `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`), interlineado `1.6` para lectura cómoda en pantalla chica.

---

## 3. Librerías de Íconos y Mapeo Exacto
**Importante:** No usar `lucide-react`. Combinar `react-icons/gi` (temática fantasía/TCG) y `@phosphor-icons/react` (UI moderna `duotone`/`fill`).

| Ubicación / Acción | Librería | Componente / Import | Estilo |
| :--- | :--- | :--- | :--- |
| Nav: Pestaña Vidas | `react-icons/gi` | `GiHeartBeats` | Tamaño `24px` |
| Nav: Pestaña Reglas | `react-icons/gi` | `GiSpellBook` | Tamaño `24px` |
| Nav: Pestaña Referencia | `react-icons/gi` | `GiPyramid` | Tamaño `24px` |
| Vidas: Selector de Color | `@phosphor-icons/react` | `Palette` | `weight="duotone"`, `24px` |
| Vidas: Reloj de Ronda | `react-icons/gi` | `GiSandClock` | Tamaño `22px` |
| Vidas: Reset Partida | `@phosphor-icons/react` | `ArrowCounterClockwise` | `weight="bold"`, `22px` |
| Vidas: Dado / Moneda | `react-icons/gi` | `GiPerspectiveDiceSixFacesRandom` | Tamaño `24px` |
| Vidas: Historial | `@phosphor-icons/react` | `Scroll` | `weight="duotone"`, `22px` |
| Vidas: Estado Supervivencia | `react-icons/gi` | `GiCrackedShield` | Tamaño `18px`, pulso dorado/rojo |
| Reglas: Buscar | `@phosphor-icons/react` | `MagnifyingGlass` | `weight="duotone"`, `20px` |
| Reglas: Limpiar Input | `@phosphor-icons/react` | `XCircle` | `weight="fill"`, `20px` |
| Reglas: Chip Glosario | `react-icons/gi` | `GiCrossedSwords` | Tamaño `16px` |
| Reglas: Chip Torneos | `react-icons/gi` | `GiTrophyCup` | Tamaño `16px` |
| Reglas: Chip Sanciones | `react-icons/gi` | `GiGavel` | Tamaño `16px` |
| Herramientas: Compartir App | `@phosphor-icons/react` | `ShareNetwork` | `weight="duotone"`, `20px` |