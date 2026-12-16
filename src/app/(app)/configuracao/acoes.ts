"use server";
// Ações da Configuração (só admin). Cada uma confere o perfil no servidor (exigirAdmin)
// e grava com o login do próprio admin, então a RLS do banco também barra quem não é admin.
// Só a criação de usuários usa a chave secreta (o Auth do Supabase exige).
//
// As cotações antigas não mudam com estas edições: cada cotação guarda o próprio retrato (R26).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteAdmin, clienteDoUsuario } from "@/servidor/supabase";
import { UFS, reaisParaCentavos } from "@/ui/formato";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const lista = (f: FormData, k: string) => f.getAll(k).map(String).filter(Boolean);
const CODIGO = /^[a-z0-9_-]{2,60}$/;

/** Volta para a tela com a mensagem na URL (o componente Aviso mostra e anuncia). */
function voltar(caminho: string, msg: string, erro = false): never {
  revalidatePath("/", "layout");
  redirect(`${caminho}?${erro ? "erro" : "ok"}=${encodeURIComponent(msg)}`);
}

/** Erro do banco em português. 23503 = item usado em outro lugar (chave estrangeira). */
function erroDoBanco(e: { code?: string; message: string }): string {
  if (e.code === "23503") return "o item está em uso (em uma negociação, plano, base ou tabela). Tire o uso antes de apagar.";
  if (e.code === "23505") return "já existe um item com esse código.";
  if (e.code === "23514") return "algum valor está fora do permitido (por exemplo, data final antes da inicial ou valor negativo).";
  return e.message;
}

function inteiro(v: string, padrao = 0): number {
  const n = Number(v);
  return Number.isInteger(n) ? n : padrao;
}

// ---------- Regionais ----------

function lerUfs(texto: string): string[] | null {
  const ufs = texto.toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  return ufs.every((u) => UFS.includes(u)) ? [...new Set(ufs)] : null;
}

export async function salvarRegional(f: FormData) {
  await exigirAdmin();
  const caminho = "/configuracao/regionais";
  const novo = txt(f, "novo") === "1";
  const id = txt(f, "id");
  const nome = txt(f, "nome");
  const ufs = lerUfs(txt(f, "ufs"));
  if (!CODIGO.test(id)) voltar(caminho, "o código usa só letras minúsculas, números, _ ou - (ex.: sul).", true);
  if (!nome) voltar(caminho, "informe o nome da regional.", true);
  if (!ufs) voltar(caminho, "alguma UF não existe. Use siglas separadas por vírgula, ex.: SP, RJ.", true);
  const supabase = await clienteDoUsuario();
  // Uma UF só pode estar em uma regional (R1: a UF decide a regional).
  const { data: outras } = await supabase.from("regionais").select("id, nome, ufs").neq("id", id);
  const repetida = ufs!.find((u) => outras?.some((r) => r.ufs.includes(u)));
  if (repetida) {
    const dona = outras!.find((r) => r.ufs.includes(repetida))!;
    voltar(caminho, `a UF ${repetida} já está na regional ${dona.nome}. Tire de lá antes.`, true);
  }
  const dados = { id, nome, ufs, ordem: inteiro(txt(f, "ordem")) };
  const { error } = novo
    ? await supabase.from("regionais").insert(dados)
    : await supabase.from("regionais").update(dados).eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  voltar(caminho, `Regional "${nome}" salva.`);
}

export async function apagarRegional(f: FormData) {
  await exigirAdmin();
  const caminho = "/configuracao/regionais";
  const id = txt(f, "id");
  const supabase = await clienteDoUsuario();
  // O banco apagaria em cascata a composição dos planos e as bases: aqui recusamos antes.
  const [b, p] = await Promise.all([
    supabase.from("base_regionais").select("base_id", { count: "exact", head: true }).eq("regional_id", id),
    supabase.from("plano_regionais").select("plano_id", { count: "exact", head: true }).eq("regional_id", id),
  ]);
  if ((b.count ?? 0) + (p.count ?? 0) > 0) voltar(caminho, "a regional está em uso por bases ou planos. Tire o uso antes de apagar.", true);
  const { error } = await supabase.from("regionais").delete().eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  voltar(caminho, "Regional apagada.");
}

// ---------- Bases ----------

export async function salvarBase(f: FormData) {
  await exigirAdmin();
  const caminho = "/configuracao/bases";
  const novo = txt(f, "novo") === "1";
  const id = txt(f, "id");
  const nome = txt(f, "nome");
  const regionais = lista(f, "regionais");
  if (!CODIGO.test(id)) voltar(caminho, "o código usa só letras minúsculas, números, _ ou - (ex.: base_sp).", true);
  if (!nome) voltar(caminho, "informe o nome da base.", true);
  if (!regionais.length) voltar(caminho, `marque pelo menos uma regional para a base "${nome}".`, true);
  const supabase = await clienteDoUsuario();
  const dados = { id, nome, publico: txt(f, "publico") || null, ordem: inteiro(txt(f, "ordem")) };
  const { error } = novo
    ? await supabase.from("bases").insert(dados)
    : await supabase.from("bases").update(dados).eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  await supabase.from("base_regionais").delete().eq("base_id", id);
  const { error: e2 } = await supabase
    .from("base_regionais")
    .insert(regionais.map((r, i) => ({ base_id: id, regional_id: r, ordem: i })));
  if (e2) voltar(caminho, erroDoBanco(e2), true);
  voltar(caminho, `Base "${nome}" salva.`);
}

export async function apagarBase(f: FormData) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const { error } = await supabase.from("bases").delete().eq("id", txt(f, "id"));
  if (error) voltar("/configuracao/bases", erroDoBanco(error), true);
  voltar("/configuracao/bases", "Base apagada.");
}

// ---------- Serviços ----------

export async function salvarServico(f: FormData) {
  await exigirAdmin();
  const caminho = "/configuracao/servicos";
  const novo = txt(f, "novo") === "1";
  const id = txt(f, "id");
  const nome = txt(f, "nome");
  if (!CODIGO.test(id)) voltar(caminho, "o código usa só letras minúsculas, números, _ ou - (ex.: guincho).", true);
  if (!nome) voltar(caminho, "informe o nome do serviço.", true);
  const supabase = await clienteDoUsuario();
  const dados = { id, nome, tipo: txt(f, "tipo") || null, descricao: txt(f, "descricao") || null, ordem: inteiro(txt(f, "ordem")) };
  const { error } = novo
    ? await supabase.from("servicos").insert(dados)
    : await supabase.from("servicos").update(dados).eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  voltar(caminho, `Serviço "${nome}" salvo.`);
}

export async function apagarServico(f: FormData) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const { error } = await supabase.from("servicos").delete().eq("id", txt(f, "id"));
  if (error) voltar("/configuracao/servicos", erroDoBanco(error), true);
  voltar("/configuracao/servicos", "Serviço apagado.");
}

// ---------- Adicionais ----------

export async function salvarAdicional(f: FormData) {
  await exigirAdmin();
  const caminho = "/configuracao/adicionais";
  const novo = txt(f, "novo") === "1";
  const id = txt(f, "id");
  const nome = txt(f, "nome");
  const preco = reaisParaCentavos(txt(f, "preco"));
  const conflitos = lista(f, "conflita_com").filter((c) => c !== id);
  if (!CODIGO.test(id)) voltar(caminho, "o código usa só letras minúsculas, números, _ ou - (ex.: vidros).", true);
  if (!nome) voltar(caminho, "informe o nome do adicional.", true);
  if (preco === null) voltar(caminho, `informe o preço de "${nome}", ex.: 25,00.`, true);
  const supabase = await clienteDoUsuario();
  const dados = { id, nome, preco_centavos: preco, conflita_com: conflitos, ordem: inteiro(txt(f, "ordem")) };
  const { error } = novo
    ? await supabase.from("adicionais").insert(dados)
    : await supabase.from("adicionais").update(dados).eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  // Conflito vale nos dois sentidos: deixa os outros adicionais coerentes com este.
  const { data: outros } = await supabase.from("adicionais").select("id, conflita_com").neq("id", id);
  for (const o of outros ?? []) {
    const tem = o.conflita_com.includes(id);
    const deve = conflitos.includes(o.id);
    if (tem !== deve) {
      const nova = deve ? [...o.conflita_com, id] : o.conflita_com.filter((c: string) => c !== id);
      await supabase.from("adicionais").update({ conflita_com: nova }).eq("id", o.id);
    }
  }
  voltar(caminho, `Adicional "${nome}" salvo.`);
}

export async function apagarAdicional(f: FormData) {
  await exigirAdmin();
  const id = txt(f, "id");
  const supabase = await clienteDoUsuario();
  const { error } = await supabase.from("adicionais").delete().eq("id", id);
  if (error) voltar("/configuracao/adicionais", erroDoBanco(error), true);
  const { data: outros } = await supabase.from("adicionais").select("id, conflita_com").contains("conflita_com", [id]);
  for (const o of outros ?? []) {
    await supabase.from("adicionais").update({ conflita_com: o.conflita_com.filter((c: string) => c !== id) }).eq("id", o.id);
  }
  voltar("/configuracao/adicionais", "Adicional apagado.");
}

// ---------- Planos ----------

export async function criarPlano(f: FormData) {
  await exigirAdmin();
  const id = txt(f, "id");
  const nome = txt(f, "nome");
  if (!CODIGO.test(id)) voltar("/configuracao/planos", "o código usa só letras minúsculas, números, _ ou - (ex.: premium).", true);
  if (!nome) voltar("/configuracao/planos", "informe o nome do plano.", true);
  const supabase = await clienteDoUsuario();
  const { data: ultimo } = await supabase.from("planos").select("ordem").order("ordem", { ascending: false }).limit(1);
  const { error } = await supabase.from("planos").insert({ id, nome, ordem: (ultimo?.[0]?.ordem ?? 0) + 1 });
  if (error) voltar("/configuracao/planos", erroDoBanco(error), true);
  revalidatePath("/", "layout");
  redirect(`/configuracao/planos/${id}?ok=${encodeURIComponent("Plano criado. Agora monte a composição por regional.")}`);
}

/**
 * Salva o plano inteiro: dados, regionais onde é vendido e, para cada regional,
 * os serviços (com detalhe) e os adicionais oferecidos (com preço daquele plano).
 * Campos: regional=<id>, servico:<reg>=<serv>, detalhe:<reg>:<serv>, adicional:<reg>=<ad>, preco:<reg>:<ad>.
 */
export async function salvarPlano(f: FormData) {
  await exigirAdmin();
  const id = txt(f, "id");
  const caminho = `/configuracao/planos/${id}`;
  const nome = txt(f, "nome");
  const tipo = txt(f, "tipo_veiculo");
  if (!nome) voltar(caminho, "informe o nome do plano.", true);
  if (tipo && !["carro", "moto", "caminhao"].includes(tipo)) voltar(caminho, "tipo de veículo inválido.", true);
  const regionais = lista(f, "regional");
  const servicos: { plano_id: string; regional_id: string; servico_id: string; detalhe: string | null; ordem: number }[] = [];
  const adicionais: { plano_id: string; regional_id: string; adicional_id: string; preco_centavos: number; ordem: number }[] = [];
  for (const reg of regionais) {
    lista(f, `servico:${reg}`).forEach((s, i) =>
      servicos.push({ plano_id: id, regional_id: reg, servico_id: s, detalhe: txt(f, `detalhe:${reg}:${s}`) || null, ordem: i }),
    );
    for (const [i, a] of lista(f, `adicional:${reg}`).entries()) {
      const preco = reaisParaCentavos(txt(f, `preco:${reg}:${a}`));
      if (preco === null) voltar(caminho, `informe o preço do adicional ${a} na regional ${reg}, ex.: 25,00.`, true);
      adicionais.push({ plano_id: id, regional_id: reg, adicional_id: a, preco_centavos: preco!, ordem: i });
    }
    if (!servicos.some((s) => s.regional_id === reg)) voltar(caminho, `marque pelo menos um serviço na regional ${reg}.`, true);
  }
  const supabase = await clienteDoUsuario();
  const { error } = await supabase
    .from("planos")
    .update({ nome, descricao: txt(f, "descricao") || null, tipo_veiculo: tipo || null, ordem: inteiro(txt(f, "ordem")) })
    .eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  // Troca a composição inteira (é pequena: algumas regionais × dezenas de serviços).
  for (const t of ["plano_servicos", "plano_adicionais", "plano_regionais"]) {
    const { error: e } = await supabase.from(t).delete().eq("plano_id", id);
    if (e) voltar(caminho, erroDoBanco(e), true);
  }
  const inserts = [
    regionais.length ? supabase.from("plano_regionais").insert(regionais.map((r, i) => ({ plano_id: id, regional_id: r, ordem: i }))) : null,
    servicos.length ? supabase.from("plano_servicos").insert(servicos) : null,
    adicionais.length ? supabase.from("plano_adicionais").insert(adicionais) : null,
  ];
  for (const p of inserts) {
    const r = p ? await p : null;
    if (r?.error) voltar(caminho, erroDoBanco(r.error), true);
  }
  voltar(caminho, `Plano "${nome}" salvo. A próxima cotação já usa esta composição.`);
}

export async function apagarPlano(f: FormData) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const caminho = "/configuracao/planos";
  const id = txt(f, "id");
  // Plano em uso não se apaga: sem ele, as cotações novas ficariam sem plano.
  const [planos, faixas, cotacoes] = await Promise.all([
    supabase.from("planos").select("id", { count: "exact", head: true }),
    supabase.from("faixas").select("id", { count: "exact", head: true }).not(`mensalidades->>${id}`, "is", null),
    supabase.from("cotacoes").select("id", { count: "exact", head: true }).eq("plano_escolhido", id),
  ]);
  if ((planos.count ?? 0) <= 1) voltar(caminho, "este é o único plano. Sem nenhum plano, nenhuma cotação teria o que oferecer.", true);
  if ((faixas.count ?? 0) > 0) voltar(caminho, `o plano tem mensalidade em ${faixas.count} faixas das tabelas de preço. Tire o preço dele das tabelas antes de apagar.`, true);
  if ((cotacoes.count ?? 0) > 0) voltar(caminho, "o plano foi escolhido em cotações já geradas. Para parar de oferecê-lo, tire o preço dele das tabelas.", true);
  const { error } = await supabase.from("planos").delete().eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  voltar("/configuracao/planos", "Plano apagado. As cotações antigas continuam com o retrato delas.");
}

// ---------- Tabelas de preço ----------

/** Cria uma tabela nova copiando as faixas de outra (o jeito comum de abrir uma nova vigência). */
export async function duplicarTabela(f: FormData) {
  await exigirAdmin();
  const caminho = "/configuracao/tabelas";
  const origem = txt(f, "origem");
  const id = txt(f, "id");
  const de = txt(f, "vigente_de");
  if (!CODIGO.test(id)) voltar(caminho, "o código usa só letras minúsculas, números, _ ou - (ex.: sul-2027-01-01).", true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(de)) voltar(caminho, "informe a data de início da vigência.", true);
  const supabase = await clienteDoUsuario();
  const { data: t } = await supabase.from("tabelas").select("*").eq("id", origem).single();
  if (!t) voltar(caminho, "tabela de origem não encontrada.", true);
  const { data: faixas } = await supabase.from("faixas").select("*").eq("tabela_id", origem).order("ordem");
  const { data: ultimo } = await supabase.from("tabelas").select("ordem").order("ordem", { ascending: false }).limit(1);
  const { error } = await supabase.from("tabelas").insert({
    ...t, id, nome: `${t.nome} (a partir de ${de.split("-").reverse().join("/")})`, vigente_de: de, vigente_ate: null,
    ordem: (ultimo?.[0]?.ordem ?? 0) + 1,
  });
  if (error) voltar(caminho, erroDoBanco(error), true);
  if (faixas?.length) {
    const { error: e2 } = await supabase.from("faixas").insert(faixas.map(({ id: _id, ...fx }) => ({ ...fx, tabela_id: id }))); // eslint-disable-line @typescript-eslint/no-unused-vars
    if (e2) voltar(caminho, erroDoBanco(e2), true);
  }
  revalidatePath("/", "layout");
  redirect(`/configuracao/tabelas/${id}?ok=${encodeURIComponent("Tabela criada com as faixas da original. Ajuste a vigência e os preços.")}`);
}

/**
 * Salva a tabela inteira: cabeçalho (vigência, adesão padrão) e todas as faixas.
 * Cada faixa vem com índice i: categoria:i, de:i, ate:i, adesao:i, ptipo:i, pvalor:i, rastreador:i, remover:i,
 * e a mensalidade de cada plano em mens:i:<plano>. A linha "novo" adiciona uma faixa.
 */
export async function salvarTabela(f: FormData) {
  await exigirAdmin();
  const id = txt(f, "id");
  const caminho = `/configuracao/tabelas/${id}`;
  const nome = txt(f, "nome");
  const de = txt(f, "vigente_de");
  const ate = txt(f, "vigente_ate") || null;
  const adesao = reaisParaCentavos(txt(f, "adesao_padrao"));
  if (!nome) voltar(caminho, "informe o nome da tabela.", true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(de)) voltar(caminho, "informe a data de início da vigência.", true);
  if (ate && ate < de) voltar(caminho, "a vigência termina antes de começar. Corrija as datas.", true);
  if (adesao === null) voltar(caminho, "informe a adesão padrão, ex.: 300,00.", true);
  const planos = lista(f, "planos");
  const indices = lista(f, "faixa");
  const faixas = [];
  for (const i of indices) {
    if (txt(f, `remover:${i}`) === "1") continue;
    const nova = i === "novo";
    const categoria = txt(f, `categoria:${i}`);
    const fd = reaisParaCentavos(txt(f, `de:${i}`));
    const fa = reaisParaCentavos(txt(f, `ate:${i}`));
    if (nova && !categoria && fd === null && fa === null) continue; // linha nova em branco
    const linha = nova ? "na faixa nova" : `na faixa ${Number(i) + 1}`;
    if (!categoria) voltar(caminho, `escolha a categoria ${linha}.`, true);
    if (fd === null || fa === null || fa < fd) voltar(caminho, `confira os valores FIPE ${linha} ("até" não pode ser menor que "de").`, true);
    const adTxt = txt(f, `adesao:${i}`);
    const ad = adTxt ? reaisParaCentavos(adTxt) : null;
    if (adTxt && ad === null) voltar(caminho, `adesão inválida ${linha}. Ex.: 300,00, ou deixe em branco para usar a padrão.`, true);
    const ptipo = txt(f, `ptipo:${i}`);
    const pv = txt(f, `pvalor:${i}`);
    // Fixa: "1.500,00" → 150000 centavos. Percentual: "6,5" → 650 pontos-base. É a mesma conta (× 100), sem float.
    const pvalor = ptipo === "fixa" || ptipo === "percentual" ? reaisParaCentavos(pv) : null;
    if (pvalor === null) voltar(caminho, `confira a participação ${linha}: R$ para fixa ou % para percentual.`, true);
    const mensalidades: Record<string, number> = {};
    for (const p of planos) {
      const m = txt(f, `mens:${i}:${p}`);
      if (!m) continue;
      const c = reaisParaCentavos(m);
      if (c === null) voltar(caminho, `mensalidade inválida do plano ${p} ${linha}. Ex.: 82,00.`, true);
      mensalidades[p] = c!;
    }
    faixas.push({
      tabela_id: id, categoria_id: categoria, fipe_de_centavos: fd, fipe_ate_centavos: fa, adesao_centavos: ad,
      participacao_tipo: ptipo, participacao_valor: pvalor, cobra_rastreador: txt(f, `rastreador:${i}`) === "1",
      mensalidades, ordem: faixas.length,
    });
  }
  const supabase = await clienteDoUsuario();
  const { error } = await supabase
    .from("tabelas")
    .update({ nome, vigente_de: de, vigente_ate: ate, adesao_padrao_centavos: adesao })
    .eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  const { error: e1 } = await supabase.from("faixas").delete().eq("tabela_id", id);
  if (e1) voltar(caminho, erroDoBanco(e1), true);
  if (faixas.length) {
    const { error: e2 } = await supabase.from("faixas").insert(faixas);
    if (e2) voltar(caminho, erroDoBanco(e2), true);
  }
  voltar(caminho, `Tabela salva com ${faixas.length} faixas. A próxima cotação já usa estes preços.`);
}

export async function apagarTabela(f: FormData) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const { error } = await supabase.from("tabelas").delete().eq("id", txt(f, "id"));
  if (error) voltar("/configuracao/tabelas", erroDoBanco(error), true);
  voltar("/configuracao/tabelas", "Tabela apagada. As cotações antigas continuam com o retrato delas.");
}

// ---------- Usuários ----------

export async function salvarUsuario(f: FormData) {
  const eu = await exigirAdmin();
  const caminho = "/configuracao/usuarios";
  const id = txt(f, "id");
  const nome = txt(f, "nome");
  const papel = txt(f, "papel");
  const ativo = txt(f, "ativo") === "1";
  const whatsapp = txt(f, "whatsapp").replace(/\D/g, "");
  if (!nome) voltar(caminho, "informe o nome.", true);
  if (!["vendedor", "admin"].includes(papel)) voltar(caminho, "perfil inválido.", true);
  if (whatsapp && !/^\d{10,11}$/.test(whatsapp)) voltar(caminho, "WhatsApp com DDD, ex.: (11) 98765-4321.", true);
  // Evita que o admin se tranque para fora da Configuração.
  if (id === eu.id && (papel !== "admin" || !ativo)) voltar(caminho, "você não pode tirar o seu próprio acesso de admin.", true);
  const supabase = await clienteDoUsuario();
  const { error } = await supabase.from("perfis").update({ nome, papel, ativo, whatsapp: whatsapp || null }).eq("id", id);
  if (error) voltar(caminho, erroDoBanco(error), true);
  // Inativo também é bloqueado no Auth: não consegue entrar nem renovar a sessão aberta.
  const { error: e2 } = await clienteAdmin().auth.admin.updateUserById(id, { ban_duration: ativo ? "none" : "876000h" });
  if (e2) voltar(caminho, `perfil salvo, mas o bloqueio de acesso falhou: ${e2.message}`, true);
  voltar(caminho, `Usuário "${nome}" salvo.`);
}

export async function criarUsuario(f: FormData) {
  await exigirAdmin();
  const caminho = "/configuracao/usuarios";
  const nome = txt(f, "nome");
  const email = txt(f, "email").toLowerCase();
  const senha = String(f.get("senha") ?? "");
  const papel = txt(f, "papel");
  const whatsapp = txt(f, "whatsapp").replace(/\D/g, "");
  if (!nome) voltar(caminho, "informe o nome do novo usuário.", true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) voltar(caminho, "e-mail inválido. Ex.: nome@exemplo.com.", true);
  if (senha.length < 8) voltar(caminho, "a senha inicial precisa ter pelo menos 8 caracteres.", true);
  if (!["vendedor", "admin"].includes(papel)) voltar(caminho, "escolha o perfil.", true);
  if (whatsapp && !/^\d{10,11}$/.test(whatsapp)) voltar(caminho, "WhatsApp com DDD, ex.: (11) 98765-4321.", true);
  // O gatilho do banco cria o perfil a partir destes metadados (o papel só a chave secreta grava).
  const { error } = await clienteAdmin().auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome, whatsapp: whatsapp || null },
    app_metadata: { papel },
  });
  if (error) voltar(caminho, error.message.includes("already") ? "já existe um usuário com esse e-mail." : error.message, true);
  voltar(caminho, `Usuário "${nome}" criado como ${papel}.`);
}
