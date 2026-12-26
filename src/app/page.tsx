"use client";

import { useEffect, useRef, useState } from "react";
import { CenterControls } from "@/components/life-counter/CenterControls";
import { DiceModal } from "@/components/life-counter/DiceModal";
import { HistoryModal } from "@/components/life-counter/HistoryModal";
import { PlayerPanel } from "@/components/life-counter/PlayerPanel";
import { RoundTimerModal } from "@/components/life-counter/RoundTimerModal";
import { Modal } from "@/components/ui/Modal";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useRoundTimer, formatClock, EXTRA_TURN_SECONDS } from "@/hooks/useRoundTimer";
import { useWakeLock } from "@/hooks/useWakeLock";
import {
  DEFAULT_PLAYERS,
  type GameState,
  type LifeBurst,
  type PlayerId,
  type PlayerThemeId,
} from "@/types/lairen";

type ActiveModal = "timer" | "dice" | "history" | "reset" | null;

/** Ventana de inactividad para acumular una ráfaga de vidas. */
const LIFE_BURST_WINDOW_MS = 1200;
/** Duración del fade-out una vez cerrada la ráfaga. */
const LIFE_BURST_FADE_MS = 300;

type BurstMap = Record<PlayerId, LifeBurst | null>;
type BurstTimers = Record<PlayerId, { commit: number | null; fade: number | null }>;

const INITIAL_GAME: GameState = {
  players: DEFAULT_PLAYERS,
  turn: 1,
  roundStartedAt: null,
  logs: [],
};

const newLogId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function Home() {
  const [game, setGame] = useLocalStorage<GameState>("lairen:game", INITIAL_GAME);
  const [bursts, setBursts] = useState<BurstMap>({ player1: null, player2: null });
  const timer = useRoundTimer();
  const wakeLock = useWakeLock(true);
  const [modal, setModal] = useState<ActiveModal>(null);
  // Un solo reloj para toda la pantalla: el mismo `remaining` alimenta el
  // centro, ambos paneles y el modal. Se calcula del timestamp, así los
  // paneles quedan sincronizados sin desfasajes.
  const clock = formatClock(timer.remaining);

  // Espejos síncronos: permiten acumular ráfagas rápidas sin perder toques
  // entre renders (React puede agrupar varios eventos seguidos).
  const gameRef = useRef(game);
  const burstsRef = useRef<BurstMap>(bursts);
  const burstSeq = useRef(0);
  const burstTimers = useRef<BurstTimers>({
    player1: { commit: null, fade: null },
    player2: { commit: null, fade: null },
  });

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(
    () => () => {
      for (const player of ["player1", "player2"] as const) {
        const timers = burstTimers.current[player];
        if (timers.commit !== null) window.clearTimeout(timers.commit);
        if (timers.fade !== null) window.clearTimeout(timers.fade);
      }
    },
    []
  );

  const commitGame = (next: GameState) => {
    gameRef.current = next;
    setGame(next);
  };

  const setBurst = (player: PlayerId, burst: LifeBurst | null) => {
    burstsRef.current = { ...burstsRef.current, [player]: burst };
    setBursts(burstsRef.current);
  };

  const clearBurstTimers = (player: PlayerId) => {
    const timers = burstTimers.current[player];
    if (timers.commit !== null) window.clearTimeout(timers.commit);
    if (timers.fade !== null) window.clearTimeout(timers.fade);
    timers.commit = null;
    timers.fade = null;
  };

  const changeLife = (player: PlayerId, delta: number) => {
    const currentLife = gameRef.current.players[player].life;
    const nextLife = Math.max(0, currentLife + delta);
    const applied = nextLife - currentLife;
    if (applied === 0) return;

    // La vida se actualiza al instante; el log se consolida al cerrar la ráfaga.
    commitGame({
      ...gameRef.current,
      players: {
        ...gameRef.current.players,
        [player]: { ...gameRef.current.players[player], life: nextLife },
      },
    });

    const previous = burstsRef.current[player];
    const burst: LifeBurst = {
      id: ++burstSeq.current,
      delta: (previous && !previous.fading ? previous.delta : 0) + applied,
      fading: false,
    };
    setBurst(player, burst);

    // Cada toque reinicia la ventana de inactividad.
    clearBurstTimers(player);
    const timers = burstTimers.current[player];
    timers.commit = window.setTimeout(() => {
      timers.commit = null;
      const finished = burstsRef.current[player];
      if (!finished) return;

      if (finished.delta !== 0) {
        commitGame({
          ...gameRef.current,
          logs: [
            {
              id: newLogId(),
              timestamp: Date.now(),
              player,
              delta: finished.delta,
              newTotal: gameRef.current.players[player].life,
            },
            ...gameRef.current.logs,
          ].slice(0, 60),
        });
      }

      setBurst(player, { ...finished, fading: true });
      timers.fade = window.setTimeout(() => {
        timers.fade = null;
        setBurst(player, null);
      }, LIFE_BURST_FADE_MS);
    }, LIFE_BURST_WINDOW_MS);
  };

  const changeTheme = (player: PlayerId, theme: PlayerThemeId) => {
    commitGame({
      ...gameRef.current,
      players: {
        ...gameRef.current.players,
        [player]: { ...gameRef.current.players[player], theme },
      },
    });
  };

  const resetGame = () => {
    for (const player of ["player1", "player2"] as const) {
      clearBurstTimers(player);
      setBurst(player, null);
    }
    commitGame({
      ...gameRef.current,
      players: {
        ...gameRef.current.players,
        player1: { ...gameRef.current.players.player1, life: 20 },
        player2: { ...gameRef.current.players.player2, life: 20 },
      },
      turn: 1,
      logs: [],
    });
    timer.resetToDefault();
    setModal(null);
  };

  return (
    <main className="fixed inset-0 flex flex-col overflow-hidden bg-obsidian touch-manipulation">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden pb-[calc(64px+var(--safe-bottom))]">
        <PlayerPanel
          playerId="player2"
          name={game.players.player2.name}
          life={game.players.player2.life}
          theme={game.players.player2.theme}
          burst={bursts.player2}
          rotated
          active={game.turn === 2}
          timerClock={clock}
          timerFinished={timer.finished}
          onLifeChange={(delta) => changeLife("player2", delta)}
          onThemeChange={(theme) => changeTheme("player2", theme)}
        />

        <CenterControls
          clock={clock}
          timerRunning={timer.running}
          timerFinished={timer.finished}
          turn={game.turn}
          wakeLockActive={wakeLock.active}
          onOpenTimer={() => setModal("timer")}
          onOpenDice={() => setModal("dice")}
          onOpenHistory={() => setModal("history")}
          onSwitchTurn={() =>
            setGame((prev) => ({ ...prev, turn: prev.turn === 1 ? 2 : 1 }))
          }
          onReset={() => setModal("reset")}
        />

        <PlayerPanel
          playerId="player1"
          name={game.players.player1.name}
          life={game.players.player1.life}
          theme={game.players.player1.theme}
          burst={bursts.player1}
          active={game.turn === 1}
          timerClock={clock}
          timerFinished={timer.finished}
          onLifeChange={(delta) => changeLife("player1", delta)}
          onThemeChange={(theme) => changeTheme("player1", theme)}
        />
      </div>

      <RoundTimerModal
        open={modal === "timer"}
        onClose={() => setModal(null)}
        clock={clock}
        running={timer.running}
        finished={timer.finished}
        duration={timer.duration}
        onSetDuration={timer.setDuration}
        onToggle={timer.toggle}
        onReset={timer.reset}
        onExtendTen={() => timer.extend(EXTRA_TURN_SECONDS)}
      />

      <DiceModal open={modal === "dice"} onClose={() => setModal(null)} />

      <HistoryModal
        open={modal === "history"}
        onClose={() => setModal(null)}
        logs={game.logs}
        names={{
          player1: game.players.player1.name,
          player2: game.players.player2.name,
        }}
      />

      <Modal
        open={modal === "reset"}
        onClose={() => setModal(null)}
        title="¿Reiniciar la partida?"
        eyebrow="Confirmación"
        size="sm"
      >
        <p className="mb-5 text-sm leading-relaxed text-muted">
          Ambos jugadores volverán a <strong className="text-parchment">20 vidas</strong>,
          se borrará el historial y el reloj volverá a 35:00. Los colores elegidos se
          conservan.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setModal(null)}
            className="rounded-lg border border-gold-border bg-surface px-4 py-3 text-sm font-semibold text-parchment"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={resetGame}
            className="rounded-lg border border-gold bg-gold/15 px-4 py-3 text-sm font-bold text-gold-bright"
          >
            Reiniciar
          </button>
        </div>
      </Modal>
    </main>
  );
}
