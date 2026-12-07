"use client";

import { CheckCircle, Circle } from "@phosphor-icons/react/dist/ssr";
import { GiSandsOfTime } from "react-icons/gi";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { RuleEntry } from "@/types/lairen";

interface TurnPhasesProps {
  entries: RuleEntry[];
}

export function TurnPhases({ entries }: TurnPhasesProps) {
  const phases = entries
    .filter((entry) => entry.category === "fases-turno" && /^[1-8]$/.test(entry.sectionNumber ?? ""))
    .sort((a, b) => Number(a.sectionNumber) - Number(b.sectionNumber));

  const [checked, setChecked] = useLocalStorage<string[]>(
    "lairen:tools:phase-checklist",
    []
  );

  const toggle = (id: string) => {
    setChecked((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const reset = () => setChecked([]);

  return (
    <section className="surface-card rounded-2xl p-4">
      <header className="mb-4 flex items-center gap-3">
        <span className="rounded-xl border border-gold-border bg-gold/10 p-2">
          <GiSandsOfTime size={24} className="text-gold-bright" aria-hidden />
        </span>
        <div className="flex-1">
          <h2 className="font-display text-base font-bold text-parchment">
            Las 8 fases del turno
          </h2>
          <p className="text-xs text-muted">
            {checked.length}/{phases.length} revisadas
          </p>
        </div>
        {checked.length > 0 && (
          <button
            type="button"
            onClick={reset}
            className="rounded-full border border-gold-border px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted hover:text-gold-bright"
          >
            Limpiar
          </button>
        )}
      </header>

      <ol className="space-y-2">
        {phases.map((entry) => {
          const done = checked.includes(entry.id);
          return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => toggle(entry.id)}
                aria-pressed={done}
                className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                  done
                    ? "border-gold/50 bg-gold/10"
                    : "border-gold-border bg-surface hover:bg-elevated/60"
                }`}
              >
                {done ? (
                  <CheckCircle weight="fill" size={20} className="mt-0.5 shrink-0 text-gold-bright" />
                ) : (
                  <Circle size={20} className="mt-0.5 shrink-0 text-muted" />
                )}
                <div>
                  <p className="text-sm font-semibold text-parchment">{entry.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
                    {entry.content.replace(/\n+/g, " ").slice(0, 130)}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="mt-3 rounded-lg border border-gold-border bg-[#451A03]/50 p-3 text-xs leading-relaxed text-[#FBBF24]">
        <strong>Recordatorio:</strong> si controlás 7 o más tesoros que no sean ficha,
        saltás la Fase de Revelación. El Jugador Activo siempre tiene la prioridad.
      </p>
    </section>
  );
}
