import { GiSpellBook } from "react-icons/gi";
import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-obsidian px-6 pb-[calc(64px+var(--safe-bottom))] text-center">
      <GiSpellBook size={56} className="text-gold" aria-hidden />
      <h1 className="font-display text-2xl font-bold text-gold-bright">
        Sin conexión
      </h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted">
        No pudimos cargar esta página. Si ya abriste Lairen Companion antes, el
        contador y las reglas están disponibles en la app instalada.
      </p>
      <Link
        href="/"
        className="rounded-xl border border-gold bg-gold/10 px-5 py-3 text-sm font-bold uppercase tracking-wider text-gold-bright"
      >
        Volver al contador
      </Link>
    </main>
  );
}
