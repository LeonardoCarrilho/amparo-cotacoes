"use client";
import { useState } from "react";

/** Mostra o link público da proposta e copia com um toque. */
export function LinkProposta({ token }: { token: string }) {
  const caminho = `/p/${token}`;
  const [aviso, setAviso] = useState("");
  async function copiar() {
    const url = `${window.location.origin}${caminho}`;
    try {
      await navigator.clipboard.writeText(url);
      setAviso("Link copiado.");
    } catch {
      setAviso(`Não deu para copiar. O link é: ${url}`);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={caminho} target="_blank" rel="noopener" className="botao">Abrir proposta<span className="sr-only"> (abre em nova aba)</span></a>
      <button type="button" onClick={copiar} className="botao-secundario">Copiar link</button>
      <p role="status" aria-live="polite" className="w-full text-sm text-suave">{aviso}</p>
    </div>
  );
}
