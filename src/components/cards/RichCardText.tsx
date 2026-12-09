"use client";

import { XCircle } from "@phosphor-icons/react";
import { useMemo, useState, type ReactNode } from "react";
import {
  findGlossaryMatches,
  type GlossaryEntry,
} from "@/lib/glossaryMatcher";

interface RichCardTextProps {
  text: string;
}

interface ActiveTerm {
  key: string;
  entry: GlossaryEntry;
}

/**
 * Texto de habilidad con las palabras clave del glosario subrayadas.
 * Al tocar una se abre, justo debajo del texto y dentro de la carta, un cajón
 * con la definición oficial del Manual de Juego.
 */
export function RichCardText({ text }: RichCardTextProps) {
  const matches = useMemo(() => findGlossaryMatches(text), [text]);
  const [active, setActive] = useState<ActiveTerm | null>(null);

  const content: ReactNode[] = [];
  let cursor = 0;

  for (const match of matches) {
    if (match.start > cursor) content.push(text.slice(cursor, match.start));

    const key = `${match.start}-${match.end}`;
    const isOpen = active?.key === key;

    content.push(
      <button
        key={key}
        type="button"
        aria-expanded={isOpen}
        aria-label={`Ver definición de ${match.entry.title}`}
        title={`Ver definición de ${match.entry.title}`}
        onClick={() =>
          setActive((current) =>
            current?.key === key ? null : { key, entry: match.entry }
          )
        }
        className="cursor-pointer border-b border-dotted border-gold/70 text-gold-bright transition-colors hover:text-parchment focus-visible:outline focus-visible:outline-1 focus-visible:outline-gold"
      >
        {match.text}
      </button>
    );

    cursor = match.end;
  }

  if (cursor < text.length) content.push(text.slice(cursor));

  return (
    <>
      <p className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-parchment/85">
        {content}
      </p>

      {active && (
        <section
          role="region"
          aria-live="polite"
          aria-label={`Glosario: ${active.entry.title}`}
          className="surface-elevated mt-2 rounded-lg border-gold/60 px-3 py-2.5 shadow-[inset_0_0_22px_rgba(212,175,55,0.07)]"
        >
          <div className="mb-1 flex items-start justify-between gap-2">
            <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-gold-bright">
              {active.entry.title}
            </h3>
            <button
              type="button"
              onClick={() => setActive(null)}
              aria-label="Cerrar definición"
              className="-mr-1 -mt-0.5 shrink-0 rounded-full p-1 text-muted transition-colors hover:text-gold-bright"
            >
              <XCircle weight="fill" size={16} aria-hidden />
            </button>
          </div>
          <p className="whitespace-pre-line text-xs leading-relaxed text-parchment/85">
            {active.entry.content}
          </p>
          <p className="mt-1.5 text-[9px] uppercase tracking-[0.14em] text-muted/60">
            Glosario oficial · pág. {active.entry.page}
          </p>
        </section>
      )}
    </>
  );
}
