"use client";

import { XCircle } from "@phosphor-icons/react/dist/ssr";
import { PLAYER_THEMES, type PlayerThemeId } from "@/types/lairen";

interface ColorPickerProps {
  current: PlayerThemeId;
  onSelect: (theme: PlayerThemeId) => void;
  onClose: () => void;
}

export function ColorPicker({ current, onSelect, onClose }: ColorPickerProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="surface-elevated w-full max-w-xs rounded-2xl p-4 shadow-grimoire">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-gold-bright">
            Elegí tu estandarte
          </h3>
          <button
            type="button"
            aria-label="Cerrar selector de color"
            onClick={onClose}
            className="text-muted hover:text-parchment"
          >
            <XCircle weight="fill" size={20} />
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {PLAYER_THEMES.map((theme) => (
            <li key={theme.id}>
              <button
                type="button"
                onClick={() => onSelect(theme.id)}
                aria-pressed={current === theme.id}
                className={`flex w-full items-center gap-2 rounded-lg border px-2 py-2 text-left text-[11px] font-semibold transition-all ${
                  current === theme.id
                    ? "border-gold text-parchment"
                    : "border-gold-border text-muted hover:border-gold/60"
                }`}
              >
                <span
                  className="size-6 shrink-0 rounded-md border border-white/15 bg-cover bg-center"
                  style={{
                    // Si la imagen no existe, queda visible el gradiente base.
                    backgroundImage: theme.image
                      ? `linear-gradient(140deg, rgba(0,0,0,0.25), rgba(0,0,0,0.25)), url("${theme.image}"), linear-gradient(140deg, ${theme.from}, ${theme.to})`
                      : `linear-gradient(140deg, ${theme.from}, ${theme.to})`,
                  }}
                />
                <span className="leading-tight">{theme.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
