"use client";
import { useActionState } from "react";
import { entrar, type EstadoEntrar } from "./acoes";

export function FormEntrar() {
  const [estado, acao, enviando] = useActionState<EstadoEntrar, FormData>(entrar, {});
  return (
    <form action={acao} className="space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="rotulo">E-mail</label>
        <input
          id="email" name="email" type="email" inputMode="email" autoComplete="username" required
          defaultValue={estado.email} className="campo"
          aria-describedby={estado.erro ? "erro-entrar" : undefined} aria-invalid={estado.erro ? true : undefined}
        />
      </div>
      <div>
        <label htmlFor="senha" className="rotulo">Senha</label>
        <input
          id="senha" name="senha" type="password" autoComplete="current-password" required className="campo"
          aria-describedby={estado.erro ? "erro-entrar" : undefined} aria-invalid={estado.erro ? true : undefined}
        />
      </div>
      <p id="erro-entrar" role="alert" className="min-h-5 text-sm font-medium text-coral-escuro">{estado.erro}</p>
      <button type="submit" className="botao w-full" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
