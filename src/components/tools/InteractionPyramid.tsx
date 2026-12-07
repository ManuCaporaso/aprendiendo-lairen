"use client";

import { GiGreatPyramid } from "react-icons/gi";
import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { useMemo, useState } from "react";
import type { RuleEntry } from "@/types/lairen";

interface InteractionPyramidProps {
  entries: RuleEntry[];
}

export function InteractionPyramid({ entries }: InteractionPyramidProps) {
  const steps = useMemo(() => {
    const order: Record<string, number> = { Base: 0 };
    for (let i = 1; i <= 10; i++) order[String(i)] = i;
    return entries
      .filter((entry) => entry.category === "piramide" && entry.sectionNumber)
      .sort(
        (a, b) =>
          (order[a.sectionNumber ?? ""] ?? 99) -
          (order[b.sectionNumber ?? ""] ?? 99)
      );
  }, [entries]);

  const principles = useMemo(() => {
    const intro = entries.find((entry) => entry.id === "piramide-introduccion-y-principios");
    if (!intro) return [];
    const matches = intro.content.match(/^\d\.\s+.+$/gm) ?? [];
    return matches.slice(0, 5);
  }, [entries]);

  const [selectedId, setSelectedId] = useState<string | null>(
    steps[steps.length - 1]?.id ?? null
  );
  const selected = steps.find((entry) => entry.id === selectedId);

  const accentFor = (section?: string) => {
    if (section === "Base") return "#D4AF37";
    const n = Number(section);
    return n <= 5 ? "#DC2626" : "#3B82F6";
  };

  return (
    <section className="surface-card rounded-2xl p-4">
      <header className="mb-4 flex items-center gap-3">
        <span className="rounded-xl border border-gold-border bg-gold/10 p-2">
          <GiGreatPyramid size={26} className="text-gold-bright" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-base font-bold text-parchment">
            Pirámide de Interacciones
          </h2>
          <p className="text-xs text-muted">Base + 10 escalones · toca cada nivel</p>
        </div>
      </header>

      <div className="flex flex-col-reverse gap-1.5">
        {steps.map((entry) => {
          const isSelected = entry.id === selectedId;
          const color = accentFor(entry.sectionNumber);
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelectedId(isSelected ? null : entry.id)}
              aria-expanded={isSelected}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-all ${
                isSelected ? "bg-elevated" : "bg-surface hover:bg-elevated/60"
              }`}
              style={{ borderColor: isSelected ? color : "rgba(212,175,55,0.18)" }}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rotate-45 border"
                  style={{ borderColor: color, backgroundColor: `${color}33` }}
                />
                <span className="truncate text-xs font-semibold text-parchment">
                  {entry.sectionNumber === "Base"
                    ? "Base"
                    : `${entry.sectionNumber}º Escalón`}
                  <span className="ml-2 font-normal text-muted">
                    {entry.title.replace(/^\d+º Escalón — |^Base de la Pirámide — /, "")}
                  </span>
                </span>
              </span>
              <CaretDown
                weight="bold"
                size={16}
                className={`shrink-0 text-gold transition-transform ${isSelected ? "rotate-180" : ""}`}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-4 text-[10px] font-semibold uppercase tracking-wider text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-red-600" /> Roja · Propiedades 1–5
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-blue-500" /> Azul · Atributos 6–10
        </span>
      </div>

      {selected && (
        <div className="mt-4 rounded-xl border border-gold-border bg-obsidian/50 p-4">
          <h3 className="font-display text-sm font-bold text-gold-bright">
            {selected.title}
          </h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-[1.6] text-parchment/85">
            {selected.content}
          </p>
        </div>
      )}

      {principles.length > 0 && (
        <div className="mt-4 rounded-xl border border-gold-border bg-surface/60 p-4">
          <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-widest text-gold">
            Principios clave
          </h3>
          <ol className="space-y-1 text-sm leading-relaxed text-parchment/85">
            {principles.map((line) => (
              <li key={line} className="flex gap-2">
                <span className="text-gold">▸</span>
                <span>{line.replace(/^\d+\.\s+/, "")}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
