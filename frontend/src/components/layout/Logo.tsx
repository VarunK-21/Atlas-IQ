export function LogoMark() {
  return (
    <div
      aria-label="AtlasIQ"
      className="flex h-10 w-10 items-center justify-center rounded-2xl border border-secondary/20 bg-secondary/10 text-secondary shadow-[0_0_24px_rgba(123,208,255,0.12)]"
      title="AtlasIQ"
    >
      <svg
        aria-hidden="true"
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 100 100"
      >
        <path
          d="M50 15L85 75H15L50 15Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="5"
        />
        <circle cx="50" cy="45" fill="currentColor" r="5" />
      </svg>
    </div>
  );
}

type LogoProps = {
  compact?: boolean;
};

export function Logo({ compact = false }: LogoProps) {
  if (compact) {
    return <LogoMark />;
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <LogoMark />
      <div className="min-w-0">
        <p className="truncate font-display text-xl font-bold tracking-[-0.03em] text-primary">
          AtlasIQ
        </p>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-outline">
          Enterprise AI
        </p>
      </div>
    </div>
  );
}
