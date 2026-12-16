// Aplica as migrações de supabase/migrations no banco, em ordem, uma só vez cada.
// Roda só na máquina local:  npm run migrar   (usa SUPABASE_DB_URL do .env)
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const RAIZ = path.resolve(import.meta.dirname, "..");
process.loadEnvFile(path.join(RAIZ, ".env"));
const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error("Preencha SUPABASE_DB_URL no .env");

const cliente = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await cliente.connect();
await cliente.query(`create schema if not exists amparo_meta;
  create table if not exists amparo_meta.migracoes (nome text primary key, aplicada_em timestamptz not null default now())`);
const pasta = path.join(RAIZ, "supabase", "migrations");
for (const nome of readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort()) {
  const ja = await cliente.query("select 1 from amparo_meta.migracoes where nome = $1", [nome]);
  if (ja.rowCount) { console.log(`= ${nome}`); continue; }
  try {
    await cliente.query("begin");
    await cliente.query(readFileSync(path.join(pasta, nome), "utf8"));
    await cliente.query("insert into amparo_meta.migracoes (nome) values ($1)", [nome]);
    await cliente.query("commit");
    console.log(`+ ${nome}`);
  } catch (e) {
    await cliente.query("rollback");
    console.error(`x ${nome}: ${(e as Error).message}`);
    process.exitCode = 1;
    break;
  }
}
await cliente.end();
