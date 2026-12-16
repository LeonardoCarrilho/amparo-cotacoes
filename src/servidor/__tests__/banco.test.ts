// Testes contra o Supabase de verdade (precisam do .env e do material/dados.json; sem eles, são pulados).
// 1) O motor, com os dados lidos do banco, bate os 10 casos de conferência.
// 2) A RLS faz o que promete.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe as describeBase, expect, it } from "vitest";
import type { EntradaCotacao } from "@/motor/tipos";
import { cotarComBanco } from "../cotar-no-servidor";
import { carregarDadosMotor } from "../dados-motor";

const RAIZ = path.resolve(__dirname, "../../..");
const ENV = path.join(RAIZ, ".env");
const ARQUIVO = path.join(RAIZ, "material", "dados.json");
if (existsSync(ENV)) process.loadEnvFile(ENV);
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUB, SUPABASE_SECRET_KEY: SEC } = process.env;
const pronto = Boolean(URL_ && PUB && SEC && process.env.SEED_SENHA_VENDEDOR && existsSync(ARQUIVO));
const describe = pronto ? describeBase : describeBase.skip;

const semSessao = { auth: { persistSession: false, autoRefreshToken: false } };
const novo = (chave: string) => createClient(URL_!, chave, semSessao);

async function logar(email: string, senha: string) {
  const c = novo(PUB!);
  const { error } = await c.auth.signInWithPassword({ email, password: senha });
  if (error) throw new Error(`login ${email}: ${error.message}`);
  return c;
}

const bruto = pronto ? JSON.parse(readFileSync(ARQUIVO, "utf8")) : { casos_de_conferencia: { casos: [] } };
const casos = bruto.casos_de_conferencia.casos as { id: string; titulo: string; entrada: EntradaCotacao; esperado: object }[];

describe("motor com dados vindos do banco", () => {
  let vendedor: SupabaseClient;
  beforeAll(async () => {
    vendedor = await logar("vendedor@amparo.test", process.env.SEED_SENHA_VENDEDOR!);
  });

  it("o banco devolve o mesmo conteúdo do dados.json", async () => {
    const dados = await carregarDadosMotor(vendedor);
    expect(dados.regionais).toHaveLength(5);
    expect(dados.tabelas.flatMap((t) => t.faixas)).toHaveLength(298);
    expect(dados.planos).toEqual(bruto.planos);
    expect(dados.tabelas).toEqual(bruto.tabelas);
    expect(dados.listas_de_veiculos).toEqual(bruto.listas_de_veiculos);
  });

  for (const caso of casos) {
    it(`${caso.id} — ${caso.titulo}`, async () => {
      expect(await cotarComBanco(vendedor, caso.entrada)).toMatchObject(caso.esperado);
    });
  }
});

describe("RLS", () => {
  let anon: SupabaseClient, vendedor: SupabaseClient, admin: SupabaseClient, servico: SupabaseClient;
  let negociacaoId: string, cotacaoId: string, token: string;

  beforeAll(async () => {
    anon = novo(PUB!);
    servico = novo(SEC!);
    vendedor = await logar("vendedor@amparo.test", process.env.SEED_SENHA_VENDEDOR!);
    admin = await logar("admin@amparo.test", process.env.SEED_SENHA_ADMIN!);
  });

  afterAll(async () => {
    if (cotacaoId) await servico.from("cotacoes").delete().eq("id", cotacaoId);
    if (negociacaoId) await servico.from("negociacoes").delete().eq("id", negociacaoId);
  });

  it("sem login não lê configuração, negociações nem cotações", async () => {
    for (const t of ["planos", "faixas", "negociacoes", "cotacoes", "perfis"]) {
      const { data, error } = await anon.from(t).select("*").limit(1);
      expect(error ?? data?.length === 0, t).toBeTruthy();
      expect(data ?? [], t).toHaveLength(0);
    }
  });

  it("vendedor lê a configuração, mas não altera", async () => {
    const { data } = await vendedor.from("planos").select("id");
    expect(data!.length).toBe(3);
    const ins = await vendedor.from("servicos").insert({ id: "teste_rls", nome: "x" });
    expect(ins.error).not.toBeNull();
    const upd = await vendedor.from("planos").update({ nome: "Hackeado" }).eq("id", "essencial").select();
    expect(upd.data ?? []).toHaveLength(0); // nenhuma linha alterada
    const del = await vendedor.from("adicionais").delete().eq("id", "vidros_75").select();
    expect(del.data ?? []).toHaveLength(0);
  });

  it("vendedor não se promove a admin", async () => {
    const { data: u } = await vendedor.auth.getUser();
    const upd = await vendedor.from("perfis").update({ papel: "admin" }).eq("id", u.user!.id).select();
    expect(upd.data ?? []).toHaveLength(0);
  });

  it("admin altera a configuração", async () => {
    const upd = await admin.from("planos").update({ nome: "Essencial" }).eq("id", "essencial").select();
    expect(upd.error).toBeNull();
    expect(upd.data).toHaveLength(1);
  });

  it("vendedor cria negociação e cotação em seu nome", async () => {
    const neg = await vendedor
      .from("negociacoes")
      .insert({
        cliente_nome: "Teste RLS", cliente_celular: "11999999999", tipo_veiculo: "carro",
        marca: "FIAT", modelo: "UNO", ano_modelo: 2020, valor_fipe_centavos: 3000000, uf: "SP", base_id: "ligados-007",
      })
      .select()
      .single();
    expect(neg.error).toBeNull();
    negociacaoId = neg.data!.id;

    const cot = await vendedor
      .from("cotacoes")
      .insert({ negociacao_id: negociacaoId, status: "ok", retrato: { teste: true } })
      .select()
      .single();
    expect(cot.error).toBeNull();
    cotacaoId = cot.data!.id;
    token = cot.data!.token;
    expect(cot.data!.numero).toBeGreaterThan(0);
  });

  it("admin vê a negociação do vendedor", async () => {
    const { data } = await admin.from("negociacoes").select("id").eq("id", negociacaoId);
    expect(data).toHaveLength(1);
  });

  it("cotação não pode ser alterada nem apagada (R26), nem pela chave secreta", async () => {
    const upd = await vendedor.from("cotacoes").update({ status: "fora_da_tabela" }).eq("id", cotacaoId).select();
    expect(upd.data ?? []).toHaveLength(0);
    const del = await vendedor.from("cotacoes").delete().eq("id", cotacaoId).select();
    expect(del.data ?? []).toHaveLength(0);
    const updAdmin = await admin.from("cotacoes").update({ status: "fora_da_tabela" }).eq("id", cotacaoId).select();
    expect(updAdmin.data ?? []).toHaveLength(0);
    const updServico = await servico.from("cotacoes").update({ status: "fora_da_tabela" }).eq("id", cotacaoId);
    expect(updServico.error?.message).toMatch(/R26/);
  });

  it("proposta pública abre só com o token", async () => {
    const ok = await anon.rpc("proposta_por_token", { p_token: token });
    expect(ok.error).toBeNull();
    expect(ok.data).toHaveLength(1);
    const errado = await anon.rpc("proposta_por_token", { p_token: crypto.randomUUID() });
    expect(errado.data ?? []).toHaveLength(0);
  });
});
