"use client";

import { useState } from "react";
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
  type PlayerId,
  type PlayerThemeId,
} from "@/types/lairen";

type ActiveModal = "timer" | "dice" | "history" | "reset" | null;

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
  const timer = useRoundTimer();
  const wakeLock = useWakeLock(true);
  const [modal, setModal] = useState<ActiveModal>(null);

  const changeLife = (player: PlayerId, delta: number) => {
    setGame((prev) => {
      const config = prev.players[player];
      const nextLife = Math.max(0, config.life + delta);
      const applied = nextLife - config.life;
      if (applied === 0) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [player]: { ...config, life: nextLife },
        },
        logs: [
          {
            id: newLogId(),
            timestamp: Date.now(),
            player,
            delta: applied,
            newTotal: nextLife,
          },
          ...prev.logs,
        ].slice(0, 60),
      };
    });
  };

  const changeTheme = (player: PlayerId, theme: PlayerThemeId) => {
    setGame((prev) => ({
      ...prev,
      players: {
        ...prev.players,
        [player]: { ...prev.players[player], theme },
      },
    }));
  };

  const resetGame = () => {
    setGame((prev) => ({
      ...prev,
      players: {
        player1: { ...prev.players.player1, life: 20 },
        player2: { ...prev.players.player2, life: 20 },
      },
      turn: 1,
      logs: [],
    }));
    timer.reset();
    setModal(null);
  };

  return (
    <main className="flex h-dvh w-full flex-col overflow-hidden bg-obsidian">
      <div className="flex min-h-0 flex-1 flex-col pb-[calc(64px+var(--safe-bottom))]">
        <PlayerPanel
          playerId="player2"
          name={game.players.player2.name}
          life={game.players.player2.life}
          theme={game.players.player2.theme}
          rotated
          active={game.turn === 2}
          onLifeChange={(delta) => changeLife("player2", delta)}
          onThemeChange={(theme) => changeTheme("player2", theme)}
        />

        <CenterControls
          clock={formatClock(timer.remaining)}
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
          active={game.turn === 1}
          onLifeChange={(delta) => changeLife("player1", delta)}
          onThemeChange={(theme) => changeTheme("player1", theme)}
        />
      </div>

      <RoundTimerModal
        open={modal === "timer"}
        onClose={() => setModal(null)}
        clock={formatClock(timer.remaining)}
        running={timer.running}
        finished={timer.finished}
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
