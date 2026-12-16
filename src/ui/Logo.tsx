/** Logotipo Amparo: um escudo com mãos em concha (o "amparo") e o nome. */
export function Logo({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  const cor = claro ? "#ffffff" : "#0e4a5a";
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M16 2 4 7v8c0 7.5 5.1 13.4 12 15 6.9-1.6 12-7.5 12-15V7L16 2Z" fill={cor} />
        <path d="M9 16c2 3.5 4.3 5 7 5s5-1.5 7-5" fill="none" stroke="#e8664f" strokeWidth="3" strokeLinecap="round" />
        <circle cx="16" cy="11" r="2.6" fill="#e8664f" />
      </svg>
      <span className={`text-xl font-bold tracking-tight ${claro ? "text-white" : "text-petroleo"}`}>Amparo</span>
    </span>
  );
}
