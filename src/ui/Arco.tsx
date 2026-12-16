/**
 * Assinatura da Amparo: a curva das "mãos em concha" do logotipo.
 * Desenha um arco coral que acolhe o que está acima dele (o preço escolhido, o título).
 * Decorativo: fica escondido do leitor de tela.
 */
export function Arco({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 16" preserveAspectRatio="none" aria-hidden="true" focusable="false" className={`block h-3 w-full ${className}`}>
      <path d="M3 3c18 10 36 11 57 11s39-1 57-11" fill="none" stroke="#e8664f" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength={1} />
    </svg>
  );
}
