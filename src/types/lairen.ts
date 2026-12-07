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
  { id: "zafiro", name: "Azul Zafiro", from: "#1B365D", to: "#2B547E" },
  { id: "arcano", name: "Púrpura Arcano", from: "#3B2667", to: "#5B3A9E" },
  { id: "carmesi", name: "Carmesí Sangre", from: "#5C1922", to: "#8B2635" },
  { id: "bosque", name: "Verde Bosque", from: "#1A4331", to: "#276348" },
  { id: "realeza", name: "Dorado Realeza", from: "#6B4F1D", to: "#9A7328" },
  { id: "averno", name: "Negro Averno", from: "#14161D", to: "#242834" },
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
