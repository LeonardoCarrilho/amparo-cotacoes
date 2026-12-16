import { formatarReais } from "./formato";

/**
 * Valor em R$ com hierarquia: reais grandes, centavos e "/mês" menores.
 * O texto lido pelo leitor de tela é o valor inteiro ("R$ 123,45 por mês").
 */
export function Valor({ centavos, porMes = false, className = "" }: { centavos: number; porMes?: boolean; className?: string }) {
  const texto = formatarReais(centavos); // "R$ 1.234,56"
  const [reais, cents = "00"] = texto.replace(/^R\$\s?/, "").split(",");
  return (
    <span className={`valor inline-flex items-baseline font-titulo font-bold text-petroleo ${className}`}>
      <span className="sr-only">{texto}{porMes ? " por mês" : ""}</span>
      <span aria-hidden="true" className="flex items-baseline">
        <span className="mr-1 text-[0.45em] font-semibold">R$</span>
        <span>{reais}</span>
        <span className="text-[0.5em]">,{cents}</span>
        {porMes && <span className="ml-1 font-sans text-[0.4em] font-normal text-suave">/mês</span>}
      </span>
    </span>
  );
}
