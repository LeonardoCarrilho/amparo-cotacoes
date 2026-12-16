// Carga do material/dados.json no Supabase e criação dos usuários de teste.
// Roda só na máquina local:  npm run seed
// Usa a chave secreta do .env (nunca vai para o navegador). Pode rodar de novo: atualiza sem duplicar.
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { DadosMotor } from "../src/motor/tipos.ts";

const RAIZ = path.resolve(import.meta.dirname, "..");
const ENV = path.join(RAIZ, ".env");
process.loadEnvFile(ENV);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
if (!url || !chave) throw new Error("Preencha NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no .env");
const supabase = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const ARQUIVO = path.join(RAIZ, "material", "dados.json");
if (!existsSync(ARQUIVO)) throw new Error("Não achei material/dados.json");
const dados = JSON.parse(readFileSync(ARQUIVO, "utf8")) as DadosMotor;

async function gravar(tabela: string, linhas: object[], chavePrimaria: string) {
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await supabase.from(tabela).upsert(linhas.slice(i, i + 500), { onConflict: chavePrimaria });
    if (error) throw new Error(`${tabela}: ${error.message}`);
  }
  console.log(`  ${tabela}: ${linhas.length}`);
}

async function carregarConfiguracao() {
  console.log("Configuração:");
  await gravar("regionais", dados.regionais.map((r, i) => ({ id: r.id, nome: r.nome, ufs: r.ufs, ordem: i })), "id");
  await gravar("bases", dados.bases.map((b, i) => ({ id: b.id, nome: b.nome, publico: b.publico ?? null, ordem: i })), "id");
  await gravar(
    "base_regionais",
    dados.bases.flatMap((b) => b.regionais.map((r, i) => ({ base_id: b.id, regional_id: r, ordem: i }))),
    "base_id,regional_id",
  );
  await gravar(
    "categorias",
    dados.categorias.map((c, i) => ({ id: c.id, nome: c.nome, tipo_veiculo: c.tipo_veiculo, desempate: c.desempate, ordem: i })),
    "id",
  );
  await gravar(
    "servicos",
    dados.servicos.map((s, i) => ({ id: s.id, nome: s.nome, tipo: s.tipo ?? null, descricao: s.descricao ?? null, ordem: i })),
    "id",
  );
  await gravar(
    "adicionais",
    dados.adicionais.map((a, i) => ({ id: a.id, nome: a.nome, preco_centavos: a.preco_centavos, conflita_com: a.conflita_com, ordem: i })),
    "id",
  );
  await gravar(
    "planos",
    dados.planos.map((p) => ({ id: p.id, nome: p.nome, descricao: p.descricao ?? null, tipo_veiculo: p.tipo_veiculo ?? null, ordem: p.ordem })),
    "id",
  );
  await gravar(
    "plano_regionais",
    dados.planos.flatMap((p) => p.regionais.map((r, i) => ({ plano_id: p.id, regional_id: r, ordem: i }))),
    "plano_id,regional_id",
  );
  await gravar(
    "plano_servicos",
    dados.planos.flatMap((p) =>
      Object.entries(p.composicao).flatMap(([reg, c]) =>
        c.servicos.map((s, i) => ({ plano_id: p.id, regional_id: reg, servico_id: s.servico, detalhe: s.detalhe ?? null, ordem: i })),
      ),
    ),
    "plano_id,regional_id,servico_id",
  );
  await gravar(
    "plano_adicionais",
    dados.planos.flatMap((p) =>
      Object.entries(p.composicao).flatMap(([reg, c]) =>
        c.adicionais.map((a, i) => ({ plano_id: p.id, regional_id: reg, adicional_id: a.adicional, preco_centavos: a.preco_centavos, ordem: i })),
      ),
    ),
    "plano_id,regional_id,adicional_id",
  );
  await gravar("listas_de_veiculos", Object.keys(dados.listas_de_veiculos).map((id) => ({ id })), "id");
  let ordem = 0;
  await gravar(
    "lista_veiculos_marcas",
    Object.entries(dados.listas_de_veiculos).flatMap(([lista, porCategoria]) =>
      Object.entries(porCategoria).flatMap(([categoria, marcas]) =>
        marcas.map((m) => ({
          lista_id: lista, categoria_id: categoria, marca: m.marca, ano_minimo: m.ano_minimo,
          familias: m.familias, versoes: m.versoes, ordem: ordem++,
        })),
      ),
    ),
    "lista_id,categoria_id,marca",
  );
  await gravar(
    "tabelas",
    dados.tabelas.map((t, i) => ({ ordem: i,
      id: t.id, regional_id: t.regional, nome: t.nome, vigente_de: t.vigente_de, vigente_ate: t.vigente_ate,
      adesao_padrao_centavos: t.adesao_padrao_centavos, lista_de_veiculos: t.lista_de_veiculos, teto_centavos: t.teto_centavos ?? null,
    })),
    "id",
  );

  // Faixas não têm chave natural: apaga as das tabelas carregadas e insere de novo.
  const ids = dados.tabelas.map((t) => t.id);
  const { error } = await supabase.from("faixas").delete().in("tabela_id", ids);
  if (error) throw new Error(`faixas (limpeza): ${error.message}`);
  const faixas = dados.tabelas.flatMap((t) =>
    t.faixas.map((f, i) => ({
      tabela_id: t.id, categoria_id: f.categoria, fipe_de_centavos: f.fipe_de_centavos, fipe_ate_centavos: f.fipe_ate_centavos,
      adesao_centavos: f.adesao_centavos, participacao_tipo: f.participacao.tipo,
      participacao_valor: f.participacao.tipo === "fixa" ? f.participacao.centavos : f.participacao.bps,
      cobra_rastreador: f.cobra_rastreador, mensalidades: f.mensalidades, ordem: i,
    })),
  );
  const ins = await supabase.from("faixas").insert(faixas);
  if (ins.error) throw new Error(`faixas: ${ins.error.message}`);
  console.log(`  faixas: ${faixas.length}`);
}

/** Senha do usuário de teste: lê do .env ou gera uma nova e grava no .env (nunca no código). */
function senha(nome: string): string {
  const atual = process.env[nome];
  if (atual) return atual;
  const nova = randomBytes(12).toString("base64url");
  appendFileSync(ENV, `\n${nome}=${nova}\n`);
  process.env[nome] = nova;
  return nova;
}

async function criarUsuario(email: string, nome: string, papel: "vendedor" | "admin", whatsapp: string, varSenha: string) {
  const password = senha(varSenha);
  const { data: lista, error: e1 } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (e1) throw new Error(e1.message);
  const existente = lista.users.find((u) => u.email === email);
  const atributos = {
    email, password, email_confirm: true,
    user_metadata: { nome, whatsapp }, app_metadata: { papel },
  };
  const { data, error } = existente
    ? await supabase.auth.admin.updateUserById(existente.id, atributos)
    : await supabase.auth.admin.createUser(atributos);
  if (error) throw new Error(`${email}: ${error.message}`);
  // Garante o perfil mesmo se o usuário já existia antes do gatilho.
  const { error: e2 } = await supabase
    .from("perfis")
    .upsert({ id: data.user.id, nome, email, whatsapp, papel, ativo: true }, { onConflict: "id" });
  if (e2) throw new Error(`perfil ${email}: ${e2.message}`);
  console.log(`  ${papel}: ${email} (senha em ${varSenha} no .env)`);
}

await carregarConfiguracao();
console.log("Usuários de teste:");
await criarUsuario("vendedor@amparo.test", "Vendedora Teste", "vendedor", "5511900000001", "SEED_SENHA_VENDEDOR");
await criarUsuario("admin@amparo.test", "Admin Teste", "admin", "5511900000002", "SEED_SENHA_ADMIN");
console.log("Pronto.");
