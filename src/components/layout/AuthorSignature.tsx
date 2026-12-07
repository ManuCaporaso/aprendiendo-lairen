export function AuthorSignature() {
  return (
    <div className="mt-8 flex justify-center border-t border-gold-border pt-6">
      <a
        href="https://manuelcaporaso.online"
        target="_blank"
        rel="noopener noreferrer"
        className="group flex flex-col items-center gap-1.5"
      >
        <span className="text-[8px] uppercase tracking-[0.4em] text-white/50 transition-colors group-hover:text-gold-bright">
          Developed by
        </span>
        <img
          src="/images/logo/logo-dev.png"
          alt="Caporaso DEV"
          className="h-6 w-auto brightness-0 invert opacity-75 transition-all group-hover:opacity-100"
        />
      </a>
    </div>
  );
}