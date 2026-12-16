/**
 * Logotipo Amparo, conceito "Abraço": a letra A com o arco coral no lugar do travessão,
 * um braço que segura por baixo (o mesmo arco do <Arco />).
 * Em fundo petróleo (claro), o A fica branco e o coral clareia para #F08B78 (4,1:1);
 * o coral padrão daria 2,95:1, abaixo dos 3:1 pedidos para símbolos.
 */
export function Logo({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  const base = claro ? "#ffffff" : "#0e4a5a";
  const acento = claro ? "#f08b78" : "#e8664f";
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="32" height="32" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d="M9 41 24 8l15 33" fill="none" stroke={base} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 29c3.5 6 7.5 8.5 12 8.5S32.5 35 36 29" fill="none" stroke={acento} strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span className={`text-xl font-extrabold tracking-tight ${claro ? "text-white" : "text-petroleo"}`}>Amparo</span>
    </span>
  );
}
