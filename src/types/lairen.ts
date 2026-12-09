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
  id: string;
  source: RuleSource;
  category: RuleCategory;
  sectionNumber?: string;
  title: string;
  penalty?: PenaltyLevel;
  content: string;
  keywords: string[];
  page: number;
  isFrequent?: boolean;
}

export interface LifeChangeLog {
  id: string;
  timestamp: number;
  player: 'player1' | 'player2';
  delta: number;
  newTotal: number;
}

export type PlayerId = 'player1' | 'player2';

export type PlayerThemeId =
  | 'zafiro'
  | 'arcano'
  | 'carmesi'
  | 'bosque'
  | 'realeza'
  | 'averno';

export interface PlayerTheme {
  id: PlayerThemeId;
  name: string;
  from: string;
  to: string;
  /** Imagen opcional en public/images/themes/ (se usa el color si no existe). */
  image?: string;
}

/** Ráfaga de cambios de vida: se acumula y se consolida en un solo log. */
export interface LifeBurst {
  id: number;
  delta: number;
  fading: boolean;
}

export interface PlayerConfig {
  id: PlayerId;
  name: string;
  life: number;
  theme: PlayerThemeId;
}

export interface GameState {
  players: Record<PlayerId, PlayerConfig>;
  turn: 1 | 2;
  roundStartedAt: number | null;
  logs: LifeChangeLog[];
}

export const PLAYER_THEMES: PlayerTheme[] = [
  {
    id: "zafiro",
    name: "Azul Zafiro",
    from: "#1B365D",
    to: "#2B547E",
    image: "/images/themes/zafiro.webp",
  },
  {
    id: "arcano",
    name: "Púrpura Arcano",
    from: "#3B2667",
    to: "#5B3A9E",
    image: "/images/themes/arcano.webp",
  },
  {
    id: "carmesi",
    name: "Carmesí Sangre",
    from: "#5C1922",
    to: "#8B2635",
    image: "/images/themes/carmesi.webp",
  },
  {
    id: "bosque",
    name: "Verde Bosque",
    from: "#1A4331",
    to: "#276348",
    image: "/images/themes/bosque.webp",
  },
  {
    id: "realeza",
    name: "Dorado Realeza",
    from: "#6B4F1D",
    to: "#9A7328",
    image: "/images/themes/realeza.webp",
  },
  {
    id: "averno",
    name: "Negro Averno",
    from: "#14161D",
    to: "#242834",
    image: "/images/themes/averno.webp",
  },
];

export const DEFAULT_PLAYERS: Record<PlayerId, PlayerConfig> = {
  player2: { id: "player2", name: "Rival", life: 20, theme: "zafiro" },
  player1: { id: "player1", name: "Vos", life: 20, theme: "arcano" },
};

export interface RuleDataset {
  version: string;
  generatedAt: string;
  sourceFile: string;
  entries: RuleEntry[];
}

/** Carta del catálogo oficial, normalizada por scripts/build-cards.mjs. */
export interface CardEntry {
  id: string;
  nombre: string;
  coste: number | null;
  texto: string | null;
  expansion: string | null;
  rareza: string | null;
  tipo: string | null;
  supertipo: string | null;
  subtipos: string[];
  aclaraciones: string | null;
  /** Solo las cartas de tipo UNIDAD tienen stats (el resto queda en null). */
  fuerza: number | null;
  resistencia: number | null;
}
