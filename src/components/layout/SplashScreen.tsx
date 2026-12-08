"use client";

import { useEffect, useState } from "react";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("lairen-splash-seen")) {
      setVisible(false);
      return;
    }

    const fadeTimer = setTimeout(() => setFading(true), 2200);
    const hideTimer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem("lairen-splash-seen", "1");
    }, 2600);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#0D0F14] px-6 pt-12 pb-16 transition-opacity duration-400 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="h-8" />

      {/* Logo central de Lairen */}
      <div className="flex flex-col items-center gap-4">
        <img
          src="/icons/icon-512.png"
          alt="Aprendiendo Lairen"
          className="h-32 w-32 rounded-3xl shadow-2xl"
        />
        <span className="font-display text-sm font-bold uppercase tracking-[0.25em] text-gold-bright">
          Aprendiendo Lairen
        </span>
      </div>

      {/* Firma inferior */}
      <div className="flex flex-col items-center gap-2">
        <span className="text-[8px] uppercase tracking-[0.4em] text-white/50">
          Developed by
        </span>
        <img
          src="/images/logo/logo-dev.png"
          alt="Caporaso DEV"
          className="h-7 w-auto opacity-95"
        />
      </div>
    </div>
  );
}