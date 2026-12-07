"use client";

import { AuthorSignature } from "@/components/layout/AuthorSignature";
import { InteractionPyramid } from "@/components/tools/InteractionPyramid";
import { TournamentTables } from "@/components/tools/TournamentTables";
import { TurnPhases } from "@/components/tools/TurnPhases";
import manualData from "@/data/manual-juego.json";
import torneoData from "@/data/reglas-torneo.json";
import type { RuleEntry } from "@/types/lairen";

const manualEntries = manualData as unknown as RuleEntry[];
const torneoEntries = torneoData as unknown as RuleEntry[];

export default function HerramientasPage() {
  return (
    <main className="min-h-dvh bg-obsidian pb-[calc(64px+var(--safe-bottom))]">
      <header className="border-b border-gold-border bg-surface/40 px-4 py-5">
        <div className="mx-auto max-w-2xl">
          <h1 className="font-display text-xl font-bold text-gold-bright">
            Referencia rápida
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Todo lo que se consulta en mesa, sin buscar.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <InteractionPyramid entries={manualEntries} />
        <TurnPhases entries={manualEntries} />
        <TournamentTables entries={torneoEntries} />
        <AuthorSignature />
      </div>
    </main>
  );
}
