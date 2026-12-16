import { ETAPAS } from "@/ui/formato";
import { mudarEtapa } from "./acoes";

/** Muda a etapa por menu + botão (não depende de arrastar: WCAG 2.5.7). Funciona sem JavaScript. */
export function SeletorEtapa({ id, etapa, rotulo }: { id: string; etapa: string; rotulo: string }) {
  const campo = `etapa-${id}`;
  return (
    <form action={mudarEtapa} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="min-w-36 flex-1">
        <label htmlFor={campo} className="sr-only">Etapa de {rotulo}</label>
        <select id={campo} name="etapa" defaultValue={etapa} className="campo">
          {ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
      </div>
      <button type="submit" className="botao-secundario" aria-label={`Mover ${rotulo} para a etapa escolhida`}>Mover</button>
    </form>
  );
}
