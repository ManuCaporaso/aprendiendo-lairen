"use client";

import { ShareNetwork } from "@phosphor-icons/react/dist/ssr";
import { GiTrophyCup } from "react-icons/gi";
import { useEffect, useState } from "react";
import type { RuleEntry } from "@/types/lairen";

interface TournamentTablesProps {
  entries: RuleEntry[];
}

const DECK_SECTIONS = ["6.1", "6.2", "6.3"] as const;

export function TournamentTables({ entries }: TournamentTablesProps) {
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(false), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const get = (num: string) => entries.find((e) => e.sectionNumber === num);
  const rounds = get("7.2");

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
    } catch {
      // Algunos navegadores bloquean el portapapeles fuera de HTTPS.
    }
    setToast(true);
  };

  return (
    <section className="surface-card rounded-2xl p-4">
      <header className="mb-4 flex items-center gap-3">
        <span className="rounded-xl border border-gold-border bg-gold/10 p-2">
          <GiTrophyCup size={26} className="text-gold-bright" aria-hidden />
        </span>
        <div className="flex-1">
          <h2 className="font-display text-base font-bold text-parchment">
            Formato Dominación
          </h2>
          <p className="text-xs text-muted">Armado de mazos y rondas suizas</p>
        </div>
      </header>

      <div className="space-y-2">
        {DECK_SECTIONS.map((num) => {
          const entry = get(num);
          if (!entry) return null;
          return (
            <div
              key={num}
              className="rounded-xl border border-gold-border bg-surface p-3"
            >
              <p className="font-display text-sm font-bold text-gold-bright">
                {entry.title.replace(/^6\.\d\s+/, "")}
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-[1.6] text-parchment/85">
                {entry.content}
              </p>
            </div>
          );
        })}
      </div>

      {rounds && (
        <div className="mt-4 rounded-xl border border-gold-border bg-surface p-3">
          <h3 className="mb-2 font-display text-sm font-bold text-gold-bright">
            {rounds.title}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gold-border text-[10px] uppercase tracking-widest text-muted">
                  <th className="pb-2 pr-3 font-semibold">Jugadores</th>
                  <th className="pb-2 pr-3 font-semibold">Rondas</th>
                  <th className="pb-2 font-semibold">Eliminación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-border/40 text-parchment/85">
                {[
                  ["6–8", "3", "—"],
                  ["9–16", "4", "Top 4"],
                  ["17–32", "5", "Top 8"],
                  ["33–64", "6", "Top 8"],
                  ["65–128", "7", "Top 8"],
                  ["129–256", "8", "Top 8"],
                  ["257–512", "9", "Top 8"],
                  ["513–1024", "10", "Top 8"],
                ].map(([players, swiss, cut]) => (
                  <tr key={players} className="text-xs">
                    <td className="py-1.5 pr-3 font-counter font-bold">{players}</td>
                    <td className="py-1.5 pr-3">{swiss}</td>
                    <td className="py-1.5">{cut}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[10px] text-muted/70">
            Total de tiempo de ronda: 35:00 + 6 turnos adicionales (10 min).
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={share}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-gold bg-gold/10 px-4 py-3 text-sm font-bold uppercase tracking-wider text-gold-bright transition-colors hover:bg-gold/20"
      >
        <ShareNetwork weight="duotone" size={20} />
        Compartir / instalar app
      </button>

      <p className="mt-2 text-center text-[11px] leading-relaxed text-muted">
        En el menú de tu navegador elegí «Agregar a pantalla de inicio». Después podés
        usar el contador y las reglas sin conexión.
      </p>

      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[calc(78px+var(--safe-bottom))] z-[110] mx-auto max-w-sm rounded-xl border border-gold bg-elevated px-4 py-3 text-center text-sm font-semibold text-gold-bright shadow-grimoire"
        >
          Link copiado. ¡A jugar!
        </div>
      )}
    </section>
  );
}
