// O motor roda no servidor: lê a configuração do banco e chama o mesmo cotar() da Fase 1.
import type { SupabaseClient } from "@supabase/supabase-js";
import { cotar } from "@/motor";
import type { EntradaCotacao, ResultadoCotacao } from "@/motor/tipos";
import { carregarDadosMotor } from "./dados-motor";

export async function cotarComBanco(
  supabase: SupabaseClient,
  entrada: EntradaCotacao,
): Promise<ResultadoCotacao> {
  const dados = await carregarDadosMotor(supabase);
  return cotar(dados, entrada);
}
