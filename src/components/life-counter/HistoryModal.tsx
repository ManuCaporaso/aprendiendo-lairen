"use client";

import { Scroll } from "@phosphor-icons/react/dist/ssr";
import { Modal } from "@/components/ui/Modal";
import type { LifeChangeLog } from "@/types/lairen";

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
  logs: LifeChangeLog[];
  names: { player1: string; player2: string };
}

export function HistoryModal({
  open,
  onClose,
  logs,
  names,
}: HistoryModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Historial de vidas" eyebrow="Esta partida">
      {logs.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-muted">
          <Scroll weight="duotone" size={40} className="text-gold/60" />
          <p className="text-sm">Todavía no se registraron cambios de vida.</p>
        </div>
      ) : (
        <ul className="max-h-[50dvh] space-y-2 overflow-y-auto pr-1">
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-gold-border bg-surface px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-parchment">
                  {names[log.player]}
                </p>
                <p className="text-xs text-muted">
                  {new Date(log.timestamp).toLocaleTimeString("es-AR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3 font-counter font-bold">
                <span className={log.delta > 0 ? "text-emerald-300" : "text-red-300"}>
                  {log.delta > 0 ? `+${log.delta}` : log.delta}
                </span>
                <span className="min-w-8 text-right text-parchment">{log.newTotal}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
