"use client";

import {
  GiGreatPyramid,
  GiHeartBeats,
  GiSpellBook,
  GiStack,
} from "react-icons/gi";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";

interface NavItem {
  href: string;
  label: string;
  Icon: ComponentType<{ size?: number | string; className?: string; "aria-hidden"?: boolean }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Vidas", Icon: GiHeartBeats },
  { href: "/cartas", label: "Cartas", Icon: GiStack },
  { href: "/reglas", label: "Reglas", Icon: GiSpellBook },
  { href: "/herramientas", label: "Referencia", Icon: GiGreatPyramid },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-50 h-[calc(64px+var(--safe-bottom))] border-t border-gold-border bg-obsidian/95 pb-[var(--safe-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.5)] backdrop-blur-md"
    >
      <ul className="mx-auto flex h-16 max-w-lg items-stretch justify-around">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold tracking-wide transition-colors ${
                  active ? "text-gold-bright" : "text-muted hover:text-parchment"
                }`}
              >
                <Icon
                  size={24}
                  className={active ? "drop-shadow-[0_0_8px_rgba(212,175,55,0.55)]" : ""}
                  aria-hidden
                />
                <span>{label}</span>
                {active && (
                  <span className="absolute bottom-0 left-1/2 h-0.5 w-10 -translate-x-1/2 rounded-full bg-gold" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
