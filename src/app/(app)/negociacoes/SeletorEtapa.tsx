import { ETAPAS, hojeEmBrasilia } from "@/ui/formato";
import { mudarEtapa } from "./acoes";

/**
 * Muda a etapa por menu + botão (não depende de arrastar: WCAG 2.5.7). Funciona sem JavaScript.
 * Ao escolher "Venda", aparece a data da venda (o CSS :has mostra o campo, sem script).
 */
export function SeletorEtapa({ id, etapa, rotulo, vendidaEm }: { id: string; etapa: string; rotulo: string; vendidaEm?: string | null }) {
  const campo = `etapa-${id}`;
  const hoje = hojeEmBrasilia();
  return (
    <form action={mudarEtapa} className="group flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="min-w-36 flex-1">
        <label htmlFor={campo} className="sr-only">Etapa de {rotulo}</label>
        <select id={campo} name="etapa" defaultValue={etapa} className="campo">
          {ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
      </div>
      <div className="hidden w-full group-has-[option[value=venda]:checked]:block">
        <label htmlFor={`venda-${id}`} className="rotulo">Data da venda</label>
        <input id={`venda-${id}`} name="vendida_em" type="date" max={hoje} defaultValue={vendidaEm ?? hoje} className="campo" />
      </div>
      <button type="submit" className="botao-secundario" aria-label={`Mover ${rotulo} para a etapa escolhida`}>Mover</button>
    </form>
  );
}
