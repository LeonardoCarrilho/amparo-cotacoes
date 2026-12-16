"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { criarNegociacao, type EstadoNova } from "../acoes";
import { TIPOS_VEICULO, UFS, formatarCelular, formatarPlaca, mascararReais, reaisParaCentavos, centavosParaTexto } from "@/ui/formato";

interface Opcao {
  code: string;
  name: string;
}

/** Campo com rótulo, dica e erro ligados por aria-describedby. */
function Campo({
  nome, rotulo, erro, dica, children,
}: { nome: string; rotulo: string; erro?: string; dica?: string; children: (props: Record<string, unknown>) => React.ReactNode }) {
  const ids = [dica && `${nome}-dica`, erro && `${nome}-erro`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={nome} className="rotulo">{rotulo}</label>
      {children({ id: nome, name: nome, "aria-describedby": ids, "aria-invalid": erro ? true : undefined, className: "campo" })}
      {dica && <p id={`${nome}-dica`} className="mt-1 text-sm text-suave">{dica}</p>}
      {erro && <p id={`${nome}-erro`} className="erro-campo">{erro}</p>}
    </div>
  );
}

async function pedirFipe(params: Record<string, string>): Promise<unknown> {
  const r = await fetch(`/api/fipe?${new URLSearchParams(params)}`);
  const corpo = await r.json();
  if (!r.ok) throw new Error(corpo.erro ?? "A consulta FIPE falhou. Digite o valor à mão.");
  return corpo;
}

export function FormNova({ bases }: { bases: { id: string; nome: string }[] }) {
  const [estado, acao, enviando] = useActionState<EstadoNova, FormData>(criarNegociacao, {});
  const v = estado.valores ?? {};
  const e = estado.erros ?? {};

  const [celular, setCelular] = useState(v.cliente_celular ?? "");
  const [placa, setPlaca] = useState(v.placa ?? "");
  const [tipo, setTipo] = useState(v.tipo_veiculo || "carro");
  const [marca, setMarca] = useState(v.marca ?? "");
  const [modelo, setModelo] = useState(v.modelo ?? "");
  const [ano, setAno] = useState(v.ano_modelo ?? "");
  const [valor, setValor] = useState(v.valor_fipe ?? "");
  const [codigo, setCodigo] = useState(v.codigo_fipe ?? "");

  // Busca FIPE em cascata: marca → modelo → ano → valor.
  const [marcas, setMarcas] = useState<Opcao[]>([]);
  const [modelos, setModelos] = useState<Opcao[]>([]);
  const [anos, setAnos] = useState<Opcao[]>([]);
  const [fMarca, setFMarca] = useState("");
  const [fModelo, setFModelo] = useState("");
  const [fAno, setFAno] = useState("");
  const [aviso, setAviso] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function rodar<T>(params: Record<string, string>, ok: (d: T) => void) {
    setCarregando(true);
    setAviso("Consultando a FIPE…");
    try {
      ok((await pedirFipe(params)) as T);
      setAviso("");
    } catch (err) {
      setAviso((err as Error).message);
    } finally {
      setCarregando(false);
    }
  }

  function trocarTipo(t: string) {
    setTipo(t);
    setMarcas([]); setModelos([]); setAnos([]); setFMarca(""); setFModelo(""); setFAno("");
    rodar<Opcao[]>({ tipo: t }, setMarcas);
  }

  // Ao abrir a tela, já carrega as marcas do tipo inicial.
  const tipoInicial = useRef(tipo);
  useEffect(() => {
    rodar<Opcao[]>({ tipo: tipoInicial.current }, setMarcas);
  }, []);

  // Os campos de baixo acompanham a busca: marca e modelo na hora; ano e valor quando o ano é escolhido.
  function limparAbaixo(nivel: "marca" | "modelo") {
    if (nivel === "marca") setModelo("");
    setAno(""); setValor(""); setCodigo("");
  }

  function escolherMarca(code: string) {
    setFMarca(code); setFModelo(""); setFAno(""); setModelos([]); setAnos([]);
    setMarca(marcas.find((o) => o.code === code)?.name ?? ""); limparAbaixo("marca");
    if (code) rodar<{ models?: Opcao[] } | Opcao[]>({ tipo, marca: code }, (d) => setModelos(Array.isArray(d) ? d : d.models ?? []));
  }
  function escolherModelo(code: string) {
    setFModelo(code); setFAno(""); setAnos([]);
    setModelo(modelos.find((o) => o.code === code)?.name ?? ""); limparAbaixo("modelo");
    // Na FIPE, o ano 32000 quer dizer "Zero km".
    if (code) rodar<Opcao[]>({ tipo, marca: fMarca, modelo: code }, (d) => setAnos(d.map((o) => ({ ...o, name: o.name.replace(/^32000/, "Zero km") }))));
  }
  function escolherAno(code: string) {
    setFAno(code);
    if (!code) return;
    rodar<{ brand: string; model: string; modelYear: number; price: string; codeFipe: string }>(
      { tipo, marca: fMarca, modelo: fModelo, ano: code },
      (d) => {
        setMarca(d.brand);
        setModelo(d.model);
        setAno(d.modelYear && d.modelYear < 3000 ? String(d.modelYear) : String(new Date().getFullYear()));
        const c = reaisParaCentavos(d.price);
        setValor(c ? centavosParaTexto(c) : "");
        setCodigo(d.codeFipe ?? "");
        setAviso(`Valor FIPE preenchido: ${d.price}. Confira os campos abaixo.`);
      },
    );
  }

  return (
    <form action={acao} noValidate className="grid gap-6 lg:grid-cols-2">
      {estado.geral && <p role="alert" className="rounded-lg bg-coral-claro p-3 font-medium text-coral-escuro lg:col-span-2">{estado.geral}</p>}
      {Object.keys(e).length > 0 && (
        <p role="alert" className="rounded-lg bg-coral-claro p-3 font-medium text-coral-escuro lg:col-span-2">
          Confira {Object.keys(e).length === 1 ? "o campo marcado" : `os ${Object.keys(e).length} campos marcados`} abaixo.
        </p>
      )}

      <fieldset className="cartao space-y-4">
        <legend className="px-1 text-lg font-bold">Cliente</legend>
        <Campo nome="cliente_nome" rotulo="Nome" erro={e.cliente_nome}>
          {(p) => <input {...p} autoComplete="name" defaultValue={v.cliente_nome} required />}
        </Campo>
        <Campo nome="cliente_celular" rotulo="Celular (WhatsApp)" erro={e.cliente_celular} dica="Com DDD.">
          {(p) => (
            <input {...p} type="tel" inputMode="tel" autoComplete="tel-national" required placeholder="(11) 98765-4321"
              value={celular} onChange={(ev) => setCelular(formatarCelular(ev.target.value))} />
          )}
        </Campo>
        <Campo nome="cliente_email" rotulo="E-mail (opcional)" erro={e.cliente_email}>
          {(p) => <input {...p} type="email" inputMode="email" autoComplete="email" defaultValue={v.cliente_email} />}
        </Campo>
      </fieldset>

      <fieldset className="cartao space-y-4 lg:row-span-2">
        <legend className="px-1 text-lg font-bold">Veículo</legend>
        <fieldset>
          <legend className="rotulo">Tipo</legend>
          <div className="grid grid-cols-3 gap-2">
            {TIPOS_VEICULO.map((t) => (
              <label key={t.id} className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-suave px-2 has-checked:border-petroleo has-checked:bg-petroleo-claro has-checked:font-bold">
                <input type="radio" name="tipo_veiculo" value={t.id} checked={tipo === t.id} onChange={() => trocarTipo(t.id)} className="size-4 accent-petroleo" />
                {t.nome}
              </label>
            ))}
          </div>
          {e.tipo_veiculo && <p className="erro-campo">{e.tipo_veiculo}</p>}
        </fieldset>

        <div className="rounded-lg bg-petroleo-claro p-3">
          <p className="mb-2 font-semibold">Buscar na tabela FIPE</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="fipe-marca" className="rotulo">Marca</label>
              <select id="fipe-marca" className="campo" value={fMarca} onChange={(ev) => escolherMarca(ev.target.value)} disabled={!marcas.length}>
                <option value="">{marcas.length ? "Escolha" : "—"}</option>
                {marcas.map((o) => <option key={o.code} value={o.code}>{o.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fipe-modelo" className="rotulo">Modelo</label>
              <select id="fipe-modelo" className="campo" value={fModelo} onChange={(ev) => escolherModelo(ev.target.value)} disabled={!modelos.length}>
                <option value="">{modelos.length ? "Escolha" : "—"}</option>
                {modelos.map((o) => <option key={o.code} value={o.code}>{o.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fipe-ano" className="rotulo">Ano</label>
              <select id="fipe-ano" className="campo" value={fAno} onChange={(ev) => escolherAno(ev.target.value)} disabled={!anos.length}>
                <option value="">{anos.length ? "Escolha" : "—"}</option>
                {anos.map((o) => <option key={o.code} value={o.code}>{o.name}</option>)}
              </select>
            </div>
          </div>
          <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm">
            {carregando ? "Consultando a FIPE…" : aviso}
          </p>
          <p className="text-sm text-suave">Sem FIPE? Preencha os campos abaixo à mão.</p>
        </div>

        <Campo nome="marca" rotulo="Marca" erro={e.marca}>
          {(p) => <input {...p} required value={marca} onChange={(ev) => setMarca(ev.target.value)} />}
        </Campo>
        <Campo nome="modelo" rotulo="Modelo (versão)" erro={e.modelo} dica="Como aparece na FIPE, ex.: Gol 1.0 Mi Total Flex 8V 4p.">
          {(p) => <input {...p} required value={modelo} onChange={(ev) => setModelo(ev.target.value)} />}
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nome="ano_modelo" rotulo="Ano do modelo" erro={e.ano_modelo}>
            {(p) => <input {...p} inputMode="numeric" maxLength={4} value={ano} onChange={(ev) => setAno(ev.target.value.replace(/\D/g, ""))} />}
          </Campo>
          <Campo nome="valor_fipe" rotulo="Valor FIPE (R$)" erro={e.valor_fipe}>
            {(p) => <input {...p} inputMode="numeric" required placeholder="0,00" value={valor} onChange={(ev) => { setValor(mascararReais(ev.target.value)); setCodigo(""); }} />}
          </Campo>
        </div>
        <input type="hidden" name="codigo_fipe" value={codigo} />
        <Campo nome="placa" rotulo="Placa (opcional)" erro={e.placa}>
          {(p) => <input {...p} autoCapitalize="characters" placeholder="ABC1D23" value={placa} onChange={(ev) => setPlaca(formatarPlaca(ev.target.value))} />}
        </Campo>
      </fieldset>

      <fieldset className="cartao space-y-4">
        <legend className="px-1 text-lg font-bold">Onde</legend>
        <Campo nome="uf" rotulo="Estado onde o veículo circula" erro={e.uf} dica="Pode ficar em branco só se a base atender uma regional só.">
          {(p) => (
            <select {...p} defaultValue={v.uf ?? ""}>
              <option value="">Escolha</option>
              {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          )}
        </Campo>
        <Campo nome="base_id" rotulo="Base" erro={e.base_id}>
          {(p) => (
            <select {...p} required defaultValue={v.base_id ?? ""}>
              <option value="">Escolha</option>
              {bases.map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
            </select>
          )}
        </Campo>
      </fieldset>

      <div className="lg:col-span-2">
        <button type="submit" className="botao w-full sm:w-auto" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar e ver os planos"}
        </button>
      </div>
    </form>
  );
}
